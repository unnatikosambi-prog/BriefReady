'use client';

import React, { useState } from 'react';
import { AppShell, type WorkspaceTab } from '@/components/AppShell';
import { BriefEditorPanel } from '@/components/BriefEditorPanel';
import { DomainChecklistPanel } from '@/components/DomainChecklistPanel';
import { QuestionsPanel } from '@/components/QuestionsPanel';
import {
  RequestInputPanel,
  type AnalysisErrorState,
} from '@/components/RequestInputPanel';
import { SplitEvidenceView } from '@/components/SplitEvidenceView';
import { buildProjectBrief } from '@/lib/output/brief';
import { SAMPLE_REQUESTS } from '@/lib/samples';
import type {
  AnalysisResponse,
  BriefSectionKey,
  Classification,
  DomainChecklistItem,
  ProjectDomain,
  VerifiedRequirement,
} from '@/lib/types';

export default function HomePage() {
  const defaultPreset = SAMPLE_REQUESTS[0];

  const [projectLabel, setProjectLabel] = useState<string>(defaultPreset.projectLabel);
  const [domain, setDomain] = useState<ProjectDomain>(defaultPreset.domain);
  const [requestText, setRequestText] = useState<string>(defaultPreset.requestText);

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('intake');
  const [selectedRequirementId, setSelectedRequirementId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<AnalysisErrorState | null>(null);

  const runAnalysis = async () => {
    setError(null);
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectLabel,
          domain,
          requestText,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError({
          code: data?.error?.code ?? `HTTP_${response.status}`,
          message:
            data?.error?.message ?? 'Analysis failed due to a server error. Please retry.',
          modelAttempted: data?.error?.modelAttempted,
        });
        return;
      }

      const result = data as AnalysisResponse;
      setAnalysis(result);
      setSelectedRequirementId(result.requirements[0]?.id ?? null);
      setActiveTab('evidence');
    } catch {
      setError({
        code: 'NETWORK_ERROR',
        message:
          'Could not reach the BriefReady analysis server. Check your connection and retry.',
      });
    } finally {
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
    setAnalysis((prev) => {
      if (!prev) return prev;
      const updatedReqs = prev.requirements.map((req) => {
        if (req.id !== id) return req;
        const nextClassification = updates.classification ?? req.classification;
        const nextExclusion =
          updates.isExclusion !== undefined ? updates.isExclusion : req.isExclusion;

        return {
          ...req,
          classification: nextClassification,
          isExclusion: nextExclusion,
          temporalScope: nextExclusion ? ('EXCLUDED' as const) : req.temporalScope,
          reviewStatus: updates.reviewStatus ?? 'USER_EDITED',
        };
      });

      // Preserve any freelancer notes already entered in the Brief editor
      const preservedNotes = new Map(
        prev.brief.sections.map((s) => [s.key, s.userNotes])
      );
      const rebuiltBrief = buildProjectBrief({
        projectLabel: prev.brief.projectLabel,
        domain: prev.domain,
        projectSummary:
          prev.brief.sections[0]?.clientStatedFacts[0]?.text.replace(/^.*? — /, '') ??
          'Client request under review.',
        modelUsed: prev.modelUsed,
        requirements: updatedReqs,
        contradictionsAndTensions: prev.contradictionsAndTensions,
      });
      rebuiltBrief.sections = rebuiltBrief.sections.map((s) => ({
        ...s,
        userNotes: preservedNotes.get(s.key) ?? '',
      }));

      return {
        ...prev,
        requirements: updatedReqs,
        brief: rebuiltBrief,
        metrics: {
          ...prev.metrics,
          confirmedCount: updatedReqs.filter(
            (r) => r.classification === 'CONFIRMED' && !r.isExclusion
          ).length,
          exclusionCount: updatedReqs.filter((r) => r.isExclusion).length,
          unclearCount: updatedReqs.filter((r) => r.classification === 'UNCLEAR').length,
          missingCount: updatedReqs.filter((r) => r.classification === 'MISSING').length,
        },
      };
    });
  };

  const handleUpdateChecklistItem = (
    id: string,
    updates: Partial<DomainChecklistItem>
  ) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        domainChecklist: prev.domainChecklist.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      };
    });
  };

  const handleAddChecklistItem = (area: string, description: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const newItem: DomainChecklistItem = {
        id: `chk-custom-${Date.now()}`,
        domain: prev.domain,
        area,
        description,
        status: 'MISSING_DECISION',
        isRecommendedClarification: true,
        supportingRequirementIds: [],
        sourceQuote: null,
        userNote: '',
      };
      return {
        ...prev,
        domainChecklist: [...prev.domainChecklist, newItem],
      };
    });
  };

  const handleUpdateQuestionText = (id: string, questionText: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === id ? { ...q, question: questionText } : q
        ),
      };
    });
  };

  const handleUpdateBriefLabel = (label: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        brief: { ...prev.brief, projectLabel: label },
      };
    });
  };

  const handleUpdateBriefSectionNotes = (key: BriefSectionKey, notes: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        brief: {
          ...prev.brief,
          sections: prev.brief.sections.map((s) =>
            s.key === key ? { ...s, userNotes: notes } : s
          ),
        },
      };
    });
  };

  const jumpToRequirementEvidence = (requirementId: string) => {
    setSelectedRequirementId(requirementId);
    setActiveTab('evidence');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      analysis={analysis}
      onResetToIntake={() => setActiveTab('intake')}
      onReanalyze={runAnalysis}
      isAnalyzing={isAnalyzing}
    >
      {activeTab === 'intake' && (
        <RequestInputPanel
          projectLabel={projectLabel}
          onProjectLabelChange={setProjectLabel}
          domain={domain}
          onDomainChange={setDomain}
          requestText={requestText}
          onRequestTextChange={setRequestText}
          onAnalyze={runAnalysis}
          isAnalyzing={isAnalyzing}
          error={error}
        />
      )}

      {activeTab === 'evidence' && analysis && (
        <SplitEvidenceView
          analysis={analysis}
          selectedRequirementId={selectedRequirementId}
          onSelectRequirement={setSelectedRequirementId}
          onHumanUpdateRequirement={handleHumanUpdateRequirement}
          onJumpToQuestions={() => setActiveTab('questions')}
        />
      )}

      {activeTab === 'checklist' && analysis && (
        <DomainChecklistPanel
          domain={analysis.domain}
          items={analysis.domainChecklist}
          onUpdateItem={handleUpdateChecklistItem}
          onAddItem={handleAddChecklistItem}
          onInspectRequirement={jumpToRequirementEvidence}
        />
      )}

      {activeTab === 'questions' && analysis && (
        <QuestionsPanel
          projectLabel={analysis.projectLabel}
          questions={analysis.questions}
          onUpdateQuestionText={handleUpdateQuestionText}
          onInspectRequirement={jumpToRequirementEvidence}
        />
      )}

      {activeTab === 'brief' && analysis && (
        <BriefEditorPanel
          brief={analysis.brief}
          onUpdateProjectLabel={handleUpdateBriefLabel}
          onUpdateSectionNotes={handleUpdateBriefSectionNotes}
          onInspectRequirement={jumpToRequirementEvidence}
        />
      )}
    </AppShell>
  );
}
