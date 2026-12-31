'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
  AppShell,
  type SessionHistoryItem,
  type WorkspaceTab,
} from '@/components/AppShell';
import { BriefEditorPanel } from '@/components/BriefEditorPanel';
import { ClientCommunicationPanel } from '@/components/ClientCommunicationPanel';
import { DomainChecklistPanel } from '@/components/DomainChecklistPanel';
import { QuestionsPanel } from '@/components/QuestionsPanel';
import {
  RequestInputPanel,
  type AnalysisErrorState,
} from '@/components/RequestInputPanel';
import { SplitEvidenceView } from '@/components/SplitEvidenceView';
import { buildProjectBrief } from '@/lib/output/brief';
import { buildClientCommunications } from '@/lib/output/communication';
import { SAMPLE_REQUESTS, type SampleRequestPreset } from '@/lib/samples';
import type {
  AnalysisResponse,
  BriefSectionKey,
  Classification,
  ClientCommunicationDrafts,
  DeliverableGroup,
  DeliverablesChecklistItem,
  DomainChecklistItem,
  ProjectDomain,
  VerifiedRequirement,
} from '@/lib/types';
import {
  buildDeliverablesChecklist,
  buildDomainChecklist,
} from '@/lib/verification/checklists';

export function WorkspaceClient({ initialSampleId }: { initialSampleId?: string }) {
  const initialPreset = initialSampleId
    ? SAMPLE_REQUESTS.find((s) => s.id === initialSampleId) ?? null
    : null;

  const [projectLabel, setProjectLabel] = useState<string>(initialPreset?.projectLabel ?? '');
  const [domain, setDomain] = useState<ProjectDomain>(initialPreset?.domain ?? 'Website');
  const [contextNote, setContextNote] = useState<string>(initialPreset?.contextNote ?? '');
  const [requestText, setRequestText] = useState<string>(initialPreset?.requestText ?? '');

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [sessionAnalyses, setSessionAnalyses] = useState<AnalysisResponse[]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('intake');
  const [selectedRequirementId, setSelectedRequirementId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const isAnalyzingRef = useRef<boolean>(false);
  const [error, setError] = useState<AnalysisErrorState | null>(null);

  const commitAnalysisUpdate = useCallback(
    (updater: (prev: AnalysisResponse) => AnalysisResponse) => {
      setAnalysis((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        setSessionAnalyses((history) =>
          history.map((item) => (item.analysisId === next.analysisId ? next : item))
        );
        return next;
      });
    },
    []
  );

  const handleProjectLabelChange = (value: string) => {
    setError(null);
    setProjectLabel(value);
  };

  const handleDomainChange = (nextDomain: ProjectDomain) => {
    setError(null);
    setDomain(nextDomain);
    if (analysis && analysis.domain !== nextDomain) {
      setAnalysis(null);
      setSelectedRequirementId(null);
    }
  };

  const handleContextNoteChange = (value: string) => {
    setError(null);
    setContextNote(value);
  };

  const handleRequestTextChange = (value: string) => {
    setError(null);
    setRequestText(value);
    if (analysis && value !== analysis.originalRequest) {
      setAnalysis(null);
      setSelectedRequirementId(null);
    }
  };

  const handleSelectExample = (preset: SampleRequestPreset) => {
    setProjectLabel(preset.projectLabel);
    setDomain(preset.domain);
    setContextNote(preset.contextNote);
    setRequestText(preset.requestText);
    setError(null);
    setAnalysis(null);
    setSelectedRequirementId(null);
  };

  const handleClearEditor = () => {
    setRequestText('');
    setError(null);
    setAnalysis(null);
    setSelectedRequirementId(null);
  };

  const handleNewAnalysis = () => {
    setProjectLabel('');
    setDomain('Website');
    setContextNote('');
    setRequestText('');
    setError(null);
    setAnalysis(null);
    setSelectedRequirementId(null);
    setActiveTab('intake');
  };

  const handleSelectHistoryItem = (analysisId: string) => {
    const found = sessionAnalyses.find((item) => item.analysisId === analysisId);
    if (!found) return;
    setAnalysis(found);
    setProjectLabel(found.projectLabel);
    setDomain(found.domain);
    setContextNote(found.contextNote ?? '');
    setRequestText(found.originalRequest);
    setSelectedRequirementId(found.requirements[0]?.id ?? null);
    setError(null);
    setActiveTab('evidence');
  };

  const runAnalysis = async () => {
    if (isAnalyzingRef.current) return;
    isAnalyzingRef.current = true;
    setError(null);
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectLabel,
          domain,
          contextNote,
          requestText,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const code = data?.error?.code ?? `HTTP_${response.status}`;
        setError({
          code,
          message:
            data?.error?.message ?? 'The analysis service is temporarily unavailable.',
        });
        return;
      }

      const result = data as AnalysisResponse;
      setAnalysis(result);
      setSessionAnalyses((prev) =>
        [result, ...prev.filter((i) => i.analysisId !== result.analysisId)].slice(0, 8)
      );
      setSelectedRequirementId(result.requirements[0]?.id ?? null);
      setActiveTab('evidence');
    } catch {
      setError({
        code: 'NETWORK_ERROR',
        message: 'Could not reach the analysis service. Please check your connection and retry.',
      });
    } finally {
      isAnalyzingRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleHumanUpdateRequirement = (
    id: string,
    updates: {
      classification?: Classification;
      isExclusion?: boolean;
      reviewStatus?: VerifiedRequirement['reviewStatus'];
    }
  ) => {
    commitAnalysisUpdate((prev) => {
      const updatedReqs = prev.requirements.map((req) => {
        if (req.id !== id) return req;

        const hasVerifiableEvidence =
          req.evidence.verified &&
          req.evidence.method !== 'NO_RELIABLE_MATCH' &&
          req.evidence.method !== 'NOT_APPLICABLE';

        const nextClassification = updates.classification ?? req.classification;
        const nextExclusion =
          updates.isExclusion !== undefined ? updates.isExclusion : req.isExclusion;

        // Enforce rule: without verifiable source evidence, an item cannot be Confirmed
        if ((nextClassification === 'CONFIRMED' || nextExclusion) && !hasVerifiableEvidence) {
          return req;
        }

        return {
          ...req,
          classification: nextClassification,
          isExclusion: nextExclusion,
          temporalScope: nextExclusion ? ('EXCLUDED' as const) : req.temporalScope,
          reviewStatus: updates.reviewStatus ?? 'USER_EDITED',
        };
      });

      const existingNotesByArea = new Map(
        prev.domainChecklist.map((item) => [item.area, item.userNote])
      );
      const rebuiltChecklist = buildDomainChecklist(
        prev.domain,
        updatedReqs,
        prev.originalRequest
      ).map((item) => ({
        ...item,
        userNote: existingNotesByArea.get(item.area) || item.userNote,
      }));

      const prevDelivMap = new Map(
        prev.deliverablesChecklist.map((d) => [d.id, d])
      );
      const customDeliverables = prev.deliverablesChecklist.filter((d) =>
        d.id.startsWith('deliv-custom-')
      );
      const rebuiltDeliverables = buildDeliverablesChecklist(
        prev.domain,
        updatedReqs,
        prev.contradictionsAndTensions,
        rebuiltChecklist
      ).map((item) => {
        const old = prevDelivMap.get(item.id);
        return old ? { ...item, checked: old.checked, title: old.title } : item;
      });

      const preservedNotes = new Map(
        prev.brief.sections.map((s) => [s.key, s.userNotes])
      );
      const rebuiltBrief = buildProjectBrief({
        projectLabel: prev.brief.projectLabel,
        domain: prev.domain,
        contextNote: prev.contextNote,
        projectSummary: prev.projectSummary,
        modelUsed: prev.modelUsed,
        requirements: updatedReqs,
        contradictionsAndTensions: prev.contradictionsAndTensions,
        questions: prev.questions,
      });
      rebuiltBrief.sections = rebuiltBrief.sections.map((s) => ({
        ...s,
        userNotes: preservedNotes.get(s.key) ?? '',
      }));

      const communicationDrafts = buildClientCommunications({
        projectLabel: prev.brief.projectLabel,
        domain: prev.domain,
        requirements: updatedReqs,
        contradictionsAndTensions: prev.contradictionsAndTensions,
        questions: prev.questions,
      });

      return {
        ...prev,
        requirements: updatedReqs,
        domainChecklist: rebuiltChecklist,
        deliverablesChecklist: [...rebuiltDeliverables, ...customDeliverables],
        brief: rebuiltBrief,
        communicationDrafts,
        metrics: {
          ...prev.metrics,
          confirmedCount: updatedReqs.filter(
            (r) => r.classification === 'CONFIRMED' && !r.isExclusion
          ).length,
          exclusionCount: updatedReqs.filter((r) => r.isExclusion).length,
          unclearCount: updatedReqs.filter((r) => r.classification === 'UNCLEAR').length,
          missingCount: updatedReqs.filter((r) => r.classification === 'MISSING').length,
          flaggedUnsupportedCount: updatedReqs.filter(
            (r) => r.reviewStatus === 'FLAGGED_UNSUPPORTED' || r.reviewStatus === 'POLARITY_ALERT'
          ).length,
        },
      };
    });
  };

  const handleToggleDeliverable = (id: string) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      deliverablesChecklist: prev.deliverablesChecklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const handleUpdateDeliverable = (
    id: string,
    updates: Partial<DeliverablesChecklistItem>
  ) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      deliverablesChecklist: prev.deliverablesChecklist.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    }));
  };

  const handleAddDeliverableItem = (
    group: DeliverableGroup,
    title: string,
    description: string
  ) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      deliverablesChecklist: [
        ...prev.deliverablesChecklist,
        {
          id: `deliv-custom-${Date.now()}`,
          group,
          title,
          description,
          checked: false,
          sourceQuote: null,
          requirementId: null,
        },
      ],
    }));
  };

  const handleUpdateDomainItem = (
    id: string,
    updates: Partial<DomainChecklistItem>
  ) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      domainChecklist: prev.domainChecklist.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    }));
  };

  const handleUpdateQuestionText = (id: string, questionText: string) => {
    commitAnalysisUpdate((prev) => {
      const nextQuestions = prev.questions.map((q) =>
        q.id === id ? { ...q, question: questionText } : q
      );
      const preservedNotes = new Map(
        prev.brief.sections.map((s) => [s.key, s.userNotes])
      );
      const rebuiltBrief = buildProjectBrief({
        projectLabel: prev.brief.projectLabel,
        domain: prev.domain,
        contextNote: prev.contextNote,
        projectSummary: prev.projectSummary,
        modelUsed: prev.modelUsed,
        requirements: prev.requirements,
        contradictionsAndTensions: prev.contradictionsAndTensions,
        questions: nextQuestions,
      });
      rebuiltBrief.sections = rebuiltBrief.sections.map((s) => ({
        ...s,
        userNotes: preservedNotes.get(s.key) ?? '',
      }));

      const communicationDrafts = buildClientCommunications({
        projectLabel: prev.brief.projectLabel,
        domain: prev.domain,
        requirements: prev.requirements,
        contradictionsAndTensions: prev.contradictionsAndTensions,
        questions: nextQuestions,
      });

      return {
        ...prev,
        questions: nextQuestions,
        brief: rebuiltBrief,
        communicationDrafts,
      };
    });
  };

  const handleUpdateBriefLabel = (label: string) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      brief: { ...prev.brief, projectLabel: label },
    }));
  };

  const handleUpdateBriefSectionNotes = (key: BriefSectionKey, notes: string) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      brief: {
        ...prev.brief,
        sections: prev.brief.sections.map((s) =>
          s.key === key ? { ...s, userNotes: notes } : s
        ),
      },
    }));
  };

  const handleUpdateCommunicationDrafts = (updates: Partial<ClientCommunicationDrafts>) => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      communicationDrafts: { ...prev.communicationDrafts, ...updates },
    }));
  };

  const handleResetCommunicationDrafts = () => {
    commitAnalysisUpdate((prev) => ({
      ...prev,
      communicationDrafts: buildClientCommunications({
        projectLabel: prev.brief.projectLabel,
        domain: prev.domain,
        requirements: prev.requirements,
        contradictionsAndTensions: prev.contradictionsAndTensions,
        questions: prev.questions,
      }),
    }));
  };

  const jumpToRequirementEvidence = (requirementId: string) => {
    setSelectedRequirementId(requirementId);
    setActiveTab('evidence');
  };

  const sessionHistoryItems: SessionHistoryItem[] = sessionAnalyses.map((item) => ({
    analysisId: item.analysisId,
    projectLabel: item.projectLabel,
    domain: item.domain,
    analyzedAt: item.analyzedAt,
  }));

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      analysis={analysis}
      sessionHistory={sessionHistoryItems}
      onSelectHistoryItem={handleSelectHistoryItem}
      onNewAnalysis={handleNewAnalysis}
      onReanalyze={runAnalysis}
      isAnalyzing={isAnalyzing}
    >
      {activeTab === 'intake' && (
        <RequestInputPanel
          projectLabel={projectLabel}
          onProjectLabelChange={handleProjectLabelChange}
          domain={domain}
          onDomainChange={handleDomainChange}
          contextNote={contextNote}
          onContextNoteChange={handleContextNoteChange}
          requestText={requestText}
          onRequestTextChange={handleRequestTextChange}
          onClearEditor={handleClearEditor}
          onSelectExample={handleSelectExample}
          onAnalyze={runAnalysis}
          isAnalyzing={isAnalyzing}
          error={error}
        />
      )}

      {activeTab === 'evidence' && analysis && (
        <SplitEvidenceView
          key={analysis.analysisId}
          analysis={analysis}
          selectedRequirementId={selectedRequirementId}
          onSelectRequirement={setSelectedRequirementId}
          onHumanUpdateRequirement={handleHumanUpdateRequirement}
          onJumpToQuestions={() => setActiveTab('questions')}
          onJumpToChecklist={() => setActiveTab('checklist')}
          onJumpToBrief={() => setActiveTab('brief')}
          onJumpToCommunication={() => setActiveTab('communication')}
        />
      )}

      {activeTab === 'checklist' && analysis && (
        <DomainChecklistPanel
          key={analysis.analysisId}
          domain={analysis.domain}
          deliverablesChecklist={analysis.deliverablesChecklist}
          domainChecklist={analysis.domainChecklist}
          onToggleDeliverable={handleToggleDeliverable}
          onUpdateDeliverable={handleUpdateDeliverable}
          onAddDeliverableItem={handleAddDeliverableItem}
          onUpdateDomainItem={handleUpdateDomainItem}
          onInspectRequirement={jumpToRequirementEvidence}
        />
      )}

      {activeTab === 'brief' && analysis && (
        <BriefEditorPanel
          key={analysis.analysisId}
          brief={analysis.brief}
          onUpdateProjectLabel={handleUpdateBriefLabel}
          onUpdateSectionNotes={handleUpdateBriefSectionNotes}
          onInspectRequirement={jumpToRequirementEvidence}
        />
      )}

      {activeTab === 'questions' && analysis && (
        <QuestionsPanel
          key={analysis.analysisId}
          projectLabel={analysis.projectLabel}
          questions={analysis.questions}
          onUpdateQuestionText={handleUpdateQuestionText}
          onInspectRequirement={jumpToRequirementEvidence}
          onOpenCommunicationAssistant={() => setActiveTab('communication')}
        />
      )}

      {activeTab === 'communication' && analysis && (
        <ClientCommunicationPanel
          key={analysis.analysisId}
          drafts={analysis.communicationDrafts}
          onUpdateDrafts={handleUpdateCommunicationDrafts}
          onResetDrafts={handleResetCommunicationDrafts}
          onBackToQuestions={() => setActiveTab('questions')}
        />
      )}
    </AppShell>
  );
}
