'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  Filter,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import type {
  AnalysisResponse,
  Classification,
  VerifiedRequirement,
} from '@/lib/types';
import { ContradictionBanner } from './ContradictionBanner';
import {
  ClassificationBadge,
  EvidenceMethodBadge,
  PriorityBadge,
  ReviewStatusTag,
  TemporalTag,
} from './StatusBadge';

type FilterMode =
  | 'ALL'
  | 'CONFIRMED'
  | 'UNCLEAR'
  | 'MISSING'
  | 'EXCLUSIONS'
  | 'NEEDS_REVIEW';

type SourceOverlayMode = 'FINDINGS' | 'PREANALYSIS' | 'BOTH';

interface SpanEntry {
  id: string;
  start: number;
  end: number;
  kind: 'CONFIRMED' | 'EXCLUSION' | 'UNCLEAR' | 'ALERT' | 'VAGUE' | 'NEGATION' | 'CUSTOM';
  requirementId?: string;
  label: string;
}

interface SplitEvidenceViewProps {
  analysis: AnalysisResponse;
  selectedRequirementId: string | null;
  onSelectRequirement: (id: string | null) => void;
  onHumanUpdateRequirement: (
    id: string,
    updates: {
      classification?: Classification;
      isExclusion?: boolean;
      reviewStatus?: VerifiedRequirement['reviewStatus'];
    }
  ) => void;
  onJumpToQuestions: () => void;
}

export function SplitEvidenceView({
  analysis,
  selectedRequirementId,
  onSelectRequirement,
  onHumanUpdateRequirement,
  onJumpToQuestions,
}: SplitEvidenceViewProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [overlayMode, setOverlayMode] = useState<SourceOverlayMode>('FINDINGS');
  const [customInspectionSpan, setCustomInspectionSpan] = useState<{
    start: number;
    end: number;
    label: string;
  } | null>(null);

  const sourceContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const selectedRequirement = useMemo(
    () => analysis.requirements.find((r) => r.id === selectedRequirementId) ?? null,
    [analysis.requirements, selectedRequirementId]
  );

  // Scroll highlighted text in left pane and selected finding card into view when needed
  useEffect(() => {
    if (sourceContainerRef.current) {
      const activeEl = sourceContainerRef.current.querySelector('[data-active-span="true"]');
      if (activeEl instanceof HTMLElement) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
    if (selectedRequirementId && cardRefs.current[selectedRequirementId]) {
      cardRefs.current[selectedRequirementId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [selectedRequirementId, customInspectionSpan]);

  // Filter findings for the right pane
  const filteredRequirements = useMemo(() => {
    return analysis.requirements.filter((req) => {
      switch (filterMode) {
        case 'CONFIRMED':
          return req.classification === 'CONFIRMED' && !req.isExclusion;
        case 'UNCLEAR':
          return req.classification === 'UNCLEAR';
        case 'MISSING':
          return req.classification === 'MISSING';
        case 'EXCLUSIONS':
          return req.isExclusion;
        case 'NEEDS_REVIEW':
          return (
            req.reviewStatus === 'NEEDS_REVIEW' ||
            req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
            req.reviewStatus === 'POLARITY_ALERT' ||
            req.linkedContradictionIds.length > 0
          );
        default:
          return true;
      }
    });
  }, [analysis.requirements, filterMode]);

  // Collect highlight spans for the left verbatim source document
  const spans = useMemo(() => {
    const list: SpanEntry[] = [];
    const textLen = analysis.originalRequest.length;

    if (overlayMode === 'FINDINGS' || overlayMode === 'BOTH') {
      for (const req of analysis.requirements) {
        const s = req.evidence.startIndex;
        const e = req.evidence.endIndex;
        if (s === null || e === null || s < 0 || e <= s || e > textLen) continue;
        const kind: SpanEntry['kind'] =
          req.reviewStatus === 'POLARITY_ALERT' ||
          req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
          req.linkedContradictionIds.length > 0
            ? 'ALERT'
            : req.isExclusion
              ? 'EXCLUSION'
              : req.classification === 'CONFIRMED'
                ? 'CONFIRMED'
                : 'UNCLEAR';

        list.push({
          id: `req-${req.id}`,
          start: s,
          end: e,
          kind,
          requirementId: req.id,
          label: req.title,
        });
      }
    }

    if (overlayMode === 'PREANALYSIS' || overlayMode === 'BOTH') {
      for (const vt of analysis.preAnalysis.vagueTerms) {
        if (!vt.contextualized) {
          list.push({
            id: vt.id,
            start: vt.startIndex,
            end: vt.endIndex,
            kind: 'VAGUE',
            label: `Vague term: ${vt.canonical}`,
          });
        }
      }
      for (const neg of analysis.preAnalysis.negations) {
        list.push({
          id: neg.id,
          start: neg.startIndex,
          end: neg.endIndex,
          kind: 'NEGATION',
          label: `Negation cue: ${neg.cue}`,
        });
      }
    }

    if (customInspectionSpan) {
      list.push({
        id: 'custom-inspect',
        start: Math.max(0, customInspectionSpan.start),
        end: Math.min(textLen, customInspectionSpan.end),
        kind: 'CUSTOM',
        label: customInspectionSpan.label,
      });
    }

    return list;
  }, [analysis, overlayMode, customInspectionSpan]);

  // Sweep-line partition so verbatim text renders in exact non-overlapping slices
  const textSegments = useMemo(() => {
    const text = analysis.originalRequest;
    const boundaries = new Set<number>([0, text.length]);
    for (const sp of spans) {
      boundaries.add(sp.start);
      boundaries.add(sp.end);
    }
    const sorted = Array.from(boundaries).sort((a, b) => a - b);

    const segments: Array<{
      start: number;
      end: number;
      text: string;
      coveringSpans: SpanEntry[];
    }> = [];

    for (let i = 0; i < sorted.length - 1; i++) {
      const start = sorted[i];
      const end = sorted[i + 1];
      if (end <= start) continue;
      const covering = spans.filter((sp) => sp.start <= start && sp.end >= end);
      segments.push({
        start,
        end,
        text: text.slice(start, end),
        coveringSpans: covering,
      });
    }
    return segments;
  }, [analysis.originalRequest, spans]);

  const handleSegmentClick = (coveringSpans: SpanEntry[]) => {
    const reqSpans = coveringSpans.filter((s) => s.requirementId);
    if (reqSpans.length === 0) return;

    setCustomInspectionSpan(null);

    // Pick narrowest span first, or cycle if clicking overlapping phrase repeatedly
    const sortedBySpecificity = [...reqSpans].sort(
      (a, b) => a.end - a.start - (b.end - b.start)
    );
    const currentIdx = sortedBySpecificity.findIndex(
      (s) => s.requirementId === selectedRequirementId
    );
    const nextSpan =
      currentIdx === -1
        ? sortedBySpecificity[0]
        : sortedBySpecificity[(currentIdx + 1) % sortedBySpecificity.length];

    const targetId = nextSpan.requirementId!;
    onSelectRequirement(targetId);
    setFilterMode('ALL');

    requestAnimationFrame(() => {
      const card = cardRefs.current[targetId];
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const handleSelectCard = (req: VerifiedRequirement) => {
    setCustomInspectionSpan(null);
    onSelectRequirement(req.id === selectedRequirementId ? null : req.id);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANE: Verbatim Client Request with Interactive Evidence Highlighting */}
      <section className="lg:col-span-5 lg:sticky lg:top-20 rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
                Verbatim Client Request
              </h2>
              <p className="text-[11px] text-slate-500">
                Unmodified original wording • Click any highlight to jump to its requirement
              </p>
            </div>
            <div className="flex items-center gap-1 rounded border border-slate-200 bg-white p-0.5">
              {(
                [
                  { id: 'FINDINGS', label: 'Findings' },
                  { id: 'PREANALYSIS', label: 'Signals' },
                  { id: 'BOTH', label: 'All' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setOverlayMode(m.id)}
                  className={`rounded px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                    overlayMode === m.id
                      ? 'bg-[#0b1628] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Source Text Body */}
        <div
          ref={sourceContainerRef}
          className="brief-scroll max-h-[58vh] overflow-y-auto px-5 py-4 text-[14.5px] leading-7 text-slate-800 whitespace-pre-wrap break-words bg-[#fcfcfd]"
          aria-label="Original client request with evidence highlights"
        >
          {textSegments.map((seg, idx) => {
            if (seg.coveringSpans.length === 0) {
              return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
            }

            const isActiveCustom = seg.coveringSpans.some((s) => s.kind === 'CUSTOM');
            const isActiveReq = seg.coveringSpans.some(
              (s) => s.requirementId && s.requirementId === selectedRequirementId
            );
            const isActive = customInspectionSpan ? isActiveCustom : isActiveReq;

            // Choose highest-priority visual category
            const kinds = new Set(seg.coveringSpans.map((s) => s.kind));
            let baseClasses = 'rounded-[3px] px-0.5 transition-colors ';
            if (kinds.has('CUSTOM')) {
              baseClasses += 'bg-teal-200/80 text-slate-950 ring-2 ring-teal-700 ';
            } else if (kinds.has('ALERT')) {
              baseClasses +=
                'bg-rose-100/90 text-rose-950 underline decoration-rose-500 decoration-2 underline-offset-2 ';
            } else if (kinds.has('EXCLUSION')) {
              baseClasses +=
                'bg-slate-200/80 text-slate-900 underline decoration-rose-600 decoration-wavy underline-offset-2 ';
            } else if (kinds.has('UNCLEAR') || kinds.has('VAGUE')) {
              baseClasses +=
                'bg-amber-100/90 text-amber-950 underline decoration-amber-500 decoration-2 underline-offset-2 ';
            } else if (kinds.has('NEGATION')) {
              baseClasses += 'bg-rose-50 text-rose-900 border-b border-rose-400 ';
            } else {
              baseClasses +=
                'bg-teal-50 text-teal-950 underline decoration-teal-500 decoration-2 underline-offset-2 ';
            }

            if (isActive) {
              baseClasses += 'ring-2 ring-[#0b1628] bg-teal-100 text-slate-950 font-medium ';
            }

            const hasClickableReq = seg.coveringSpans.some((s) => s.requirementId);
            const tooltip = seg.coveringSpans.map((s) => s.label).join(' • ');

            return (
              <span
                key={idx}
                data-active-span={isActive ? 'true' : undefined}
                title={tooltip}
                role={hasClickableReq ? 'button' : undefined}
                tabIndex={hasClickableReq ? 0 : undefined}
                onClick={
                  hasClickableReq ? () => handleSegmentClick(seg.coveringSpans) : undefined
                }
                onKeyDown={
                  hasClickableReq
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSegmentClick(seg.coveringSpans);
                        }
                      }
                    : undefined
                }
                className={`${baseClasses}${hasClickableReq ? 'cursor-pointer hover:brightness-95' : ''}`}
              >
                {seg.text}
              </span>
            );
          })}
        </div>

        {/* Active Inspection Footer */}
        <div className="border-t border-slate-200 bg-white px-4 py-3 text-xs space-y-2">
          {selectedRequirement ? (
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-800">
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Inspecting: {selectedRequirement.title}</span>
                </div>
                <p className="font-mono-code text-[11px] text-slate-500 mt-0.5">
                  {selectedRequirement.evidence.startIndex !== null
                    ? `Source offsets [${selectedRequirement.evidence.startIndex}–${selectedRequirement.evidence.endIndex}] • ${selectedRequirement.evidence.method}`
                    : selectedRequirement.classification === 'MISSING'
                      ? 'Missing decision — absent from source text'
                      : 'No reliable quote match in source text'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectRequirement(null)}
                className="shrink-0 text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Clear focus
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-200 border border-teal-500" />
                Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-500" />
                Unclear / Vague
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 border border-rose-500" />
                Exclusion
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-200 border border-rose-600" />
                Alert / Conflict
              </span>
            </div>
          )}
        </div>
      </section>

      {/* RIGHT PANE: Contradictions + Requirement Findings with Evidence & Human Review */}
      <div className="lg:col-span-7 space-y-4">
        <ContradictionBanner
          items={analysis.contradictionsAndTensions}
          onInspectSpan={(start, end, linkedReqId) => {
            if (start !== null && end !== null) {
              setCustomInspectionSpan({
                start,
                end,
                label: 'Conflicting statement span',
              });
            }
            if (linkedReqId) {
              onSelectRequirement(linkedReqId);
            }
          }}
          onJumpToQuestions={onJumpToQuestions}
        />

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Filter className="h-3.5 w-3.5 text-slate-500" />
            <span>Findings ({filteredRequirements.length})</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${analysis.requirements.length})` },
                { id: 'CONFIRMED', label: `Confirmed (${analysis.metrics.confirmedCount})` },
                { id: 'UNCLEAR', label: `Unclear (${analysis.metrics.unclearCount})` },
                { id: 'MISSING', label: `Missing (${analysis.metrics.missingCount})` },
                { id: 'EXCLUSIONS', label: `Exclusions (${analysis.metrics.exclusionCount})` },
                {
                  id: 'NEEDS_REVIEW',
                  label: `Needs Review (${
                    analysis.requirements.filter(
                      (r) =>
                        r.reviewStatus === 'NEEDS_REVIEW' ||
                        r.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
                        r.reviewStatus === 'POLARITY_ALERT' ||
                        r.linkedContradictionIds.length > 0
                    ).length
                  })`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  filterMode === tab.id
                    ? 'border-[#0b1628] bg-[#0b1628] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Findings List */}
        {filteredRequirements.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            No findings match the selected filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequirements.map((req) => {
              const isSelected = req.id === selectedRequirementId;
              const hasOverride = req.classificationOverridden;
              const isAlert =
                req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
                req.reviewStatus === 'POLARITY_ALERT';

              return (
                <article
                  key={req.id}
                  ref={(el) => {
                    cardRefs.current[req.id] = el as HTMLDivElement | null;
                  }}
                  className={`rounded-lg border bg-white transition-all ${
                    isSelected
                      ? 'border-teal-600 ring-2 ring-teal-600/20'
                      : isAlert
                        ? 'border-rose-300'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Card Header (clickable to focus source highlight) */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectCard(req)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectCard(req);
                      }
                    }}
                    className="p-4 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ClassificationBadge
                          classification={req.classification}
                          isExclusion={req.isExclusion}
                        />
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {req.category}
                        </span>
                        <PriorityBadge priority={req.priority} />
                        <TemporalTag scope={req.temporalScope} isExclusion={req.isExclusion} />
                        <ReviewStatusTag status={req.reviewStatus} />
                      </div>

                      <span className="font-mono-code text-[10px] text-slate-400">
                        {isSelected ? 'ACTIVE IN SOURCE' : 'CLICK TO LOCATE'}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 mb-1">{req.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-600">{req.explanation}</p>

                    {/* Ambiguity or Missing Decision Detail */}
                    {req.ambiguityReason && req.classification === 'UNCLEAR' && (
                      <div className="mt-2.5 flex items-start gap-2 rounded border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                        <HelpCircle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">Why unclear: </span>
                          {req.ambiguityReason}
                        </div>
                      </div>
                    )}

                    {req.missingDecision && req.classification === 'MISSING' && (
                      <div className="mt-2.5 flex items-start gap-2 rounded border border-rose-200 bg-rose-50/60 px-3 py-2 text-xs text-rose-950">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">Open decision: </span>
                          {req.missingDecision}
                        </div>
                      </div>
                    )}

                    {/* Deterministic Guardrail Override Notice */}
                    {hasOverride && req.overrideReason && (
                      <div className="mt-2.5 flex items-start gap-2 rounded border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                        <ShieldAlert className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">
                            Guardrail override (AI proposed {req.proposedClassification}):{' '}
                          </span>
                          {req.overrideReason}
                        </div>
                      </div>
                    )}

                    {/* Evidence Verification Strip */}
                    <div className="mt-3 rounded border border-slate-200 bg-slate-50/80 p-2.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Evidence Verification
                        </span>
                        <EvidenceMethodBadge
                          method={req.evidence.method}
                          similarity={req.evidence.similarity}
                        />
                      </div>

                      {req.evidence.matchedText ? (
                        <div className="space-y-1">
                          <p className="font-mono-code text-xs text-slate-900 bg-white border border-slate-200 rounded px-2 py-1.5">
                            &ldquo;{req.evidence.matchedText}&rdquo;
                          </p>
                          {req.evidence.proposedQuote &&
                            req.evidence.proposedQuote !== req.evidence.matchedText && (
                              <p className="text-[11px] text-slate-500">
                                AI proposed quote:{' '}
                                <span className="font-mono-code">
                                  &ldquo;{req.evidence.proposedQuote}&rdquo;
                                </span>
                              </p>
                            )}
                        </div>
                      ) : req.evidence.proposedQuote ? (
                        <p className="text-[11px] text-rose-800">
                          AI proposed quote not found verbatim:{' '}
                          <span className="font-mono-code">
                            &ldquo;{req.evidence.proposedQuote}&rdquo;
                          </span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          {req.evidence.notes[0] ?? 'No source quotation attached.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Human Review Controls Bar */}
                  {(() => {
                    const hasVerifiableEvidence =
                      req.evidence.verified &&
                      req.evidence.method !== 'NO_RELIABLE_MATCH' &&
                      req.evidence.method !== 'NOT_APPLICABLE';

                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-2 text-[11px]">
                        <span className="text-slate-500 font-medium">Human review decision:</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onHumanUpdateRequirement(req.id, { reviewStatus: 'USER_APPROVED' })
                            }
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-medium cursor-pointer ${
                              req.reviewStatus === 'USER_APPROVED'
                                ? 'border-teal-600 bg-teal-50 text-teal-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                            Approve
                          </button>

                          <button
                            type="button"
                            disabled={!hasVerifiableEvidence}
                            title={
                              hasVerifiableEvidence
                                ? 'Confirm requirement using verified source quote'
                                : 'Cannot confirm without verifiable source evidence — add manual notes in Project Brief'
                            }
                            onClick={() =>
                              onHumanUpdateRequirement(req.id, {
                                classification: 'CONFIRMED',
                                isExclusion: false,
                                reviewStatus: 'USER_EDITED',
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-medium ${
                              !hasVerifiableEvidence
                                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                : req.classification === 'CONFIRMED' && !req.isExclusion
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 cursor-pointer'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Confirm
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onHumanUpdateRequirement(req.id, {
                                classification: 'UNCLEAR',
                                isExclusion: false,
                                reviewStatus: 'USER_EDITED',
                              })
                            }
                            className={`rounded border px-2 py-1 font-medium cursor-pointer ${
                              req.classification === 'UNCLEAR'
                                ? 'border-amber-300 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            Unclear
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onHumanUpdateRequirement(req.id, {
                                classification: 'MISSING',
                                isExclusion: false,
                                reviewStatus: 'USER_EDITED',
                              })
                            }
                            className={`rounded border px-2 py-1 font-medium cursor-pointer ${
                              req.classification === 'MISSING'
                                ? 'border-rose-300 bg-rose-50 text-rose-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            Missing
                          </button>

                          <button
                            type="button"
                            disabled={!hasVerifiableEvidence}
                            title={
                              hasVerifiableEvidence
                                ? 'Mark as explicitly excluded by client'
                                : 'Requires verifiable source phrase to record as client-stated exclusion'
                            }
                            onClick={() =>
                              onHumanUpdateRequirement(req.id, {
                                classification: 'CONFIRMED',
                                isExclusion: true,
                                reviewStatus: 'USER_EDITED',
                              })
                            }
                            className={`rounded border px-2 py-1 font-medium ${
                              !hasVerifiableEvidence
                                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                : req.isExclusion
                                  ? 'border-rose-300 bg-rose-50 text-rose-800 cursor-pointer'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                            }`}
                          >
                            Exclusion
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
