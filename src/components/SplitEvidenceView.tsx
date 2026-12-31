'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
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
  const [detailsOpen, setDetailsOpen] = useState<boolean>(false);
  const [customInspectionSpan, setCustomInspectionSpan] = useState<{
    start: number;
    end: number;
    label: string;
  } | null>(null);

  const sourceContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const selectedRequirement = useMemo(
    () => analysis.requirements.find((r) => r.id === selectedRequirementId) ?? null,
    [analysis.requirements, selectedRequirementId]
  );

  // Map each requirement to any linked clarification question for inline display
  const questionByReqId = useMemo(() => {
    const map = new Map<string, string>();
    for (const q of analysis.questions) {
      if (q.relatedRequirementId && !map.has(q.relatedRequirementId)) {
        map.set(q.relatedRequirementId, q.question);
      }
    }
    return map;
  }, [analysis.questions]);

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
            label: `Vague expression: ${vt.canonical}`,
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

  const handleSelectRow = (req: VerifiedRequirement) => {
    setCustomInspectionSpan(null);
    onSelectRequirement(req.id === selectedRequirementId ? null : req.id);
  };

  const reviewCount = analysis.requirements.filter(
    (r) =>
      r.reviewStatus === 'NEEDS_REVIEW' ||
      r.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
      r.reviewStatus === 'POLARITY_ALERT' ||
      r.linkedContradictionIds.length > 0
  ).length;

  return (
    <div className="space-y-5 animate-reveal">
      {/* Calm Editorial Verification Summary & Filter Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `All (${analysis.requirements.length})` },
              { id: 'CONFIRMED', label: `Confirmed (${analysis.metrics.confirmedCount})` },
              { id: 'UNCLEAR', label: `Unclear (${analysis.metrics.unclearCount})` },
              { id: 'MISSING', label: `Missing (${analysis.metrics.missingCount})` },
              { id: 'EXCLUSIONS', label: `Exclusions (${analysis.metrics.exclusionCount})` },
              { id: 'NEEDS_REVIEW', label: `Needs review (${reviewCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#0b1628] text-white'
                  : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 self-start lg:self-auto text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
        >
          <span>Analysis details</span>
          <span className="font-mono-code text-[11px] text-slate-400">
            · {analysis.modelUsed}
          </span>
          {detailsOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Expandable Technical Analysis Details (Moved out of Intake!) */}
      {detailsOpen && (
        <section
          aria-label="Technical analysis details"
          className="rounded-md border border-slate-200 bg-white p-4 text-xs text-slate-700 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div>
              <span className="font-semibold text-slate-900">Deterministic pre-analysis &amp; model trace</span>
              <span className="text-slate-500 ml-2">
                ({analysis.preAnalysis.wordCount} words · {analysis.preAnalysis.characterCount} chars)
              </span>
            </div>
            <span className="font-mono-code text-[11px] text-teal-800">
              Model: {analysis.modelUsed}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Vague Terms Evaluated
              </h3>
              {analysis.preAnalysis.vagueTerms.length === 0 ? (
                <p className="text-slate-400">None detected.</p>
              ) : (
                <ul className="space-y-1">
                  {analysis.preAnalysis.vagueTerms.map((v) => (
                    <li key={v.id}>
                      <span className="font-mono-code font-medium text-slate-900">
                        &ldquo;{v.matchedText}&rdquo;
                      </span>{' '}
                      <span className="text-slate-500">
                        — {v.contextualized ? 'Context qualified' : v.categoryHint}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Negations &amp; Conditionals
              </h3>
              {analysis.preAnalysis.negations.length === 0 &&
              analysis.preAnalysis.conditionals.length === 0 ? (
                <p className="text-slate-400">None detected.</p>
              ) : (
                <ul className="space-y-1">
                  {analysis.preAnalysis.negations.map((n) => (
                    <li key={n.id} className="text-rose-800">
                      <span className="font-semibold">[Negation]</span> {n.scopeSnippet}
                    </li>
                  ))}
                  {analysis.preAnalysis.conditionals.map((c) => (
                    <li key={c.id} className="text-amber-900">
                      <span className="font-semibold">[{c.kind}]</span> {c.scopeSnippet}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Dates, Quantities &amp; Hinglish
              </h3>
              <div className="space-y-1 text-slate-600">
                <p>
                  Dates:{' '}
                  {analysis.preAnalysis.datesAndDeadlines.length > 0
                    ? analysis.preAnalysis.datesAndDeadlines.map((d) => d.matchedText).join(', ')
                    : 'None'}
                </p>
                <p>
                  Quantities:{' '}
                  {analysis.preAnalysis.numbersAndQuantities.length > 0
                    ? analysis.preAnalysis.numbersAndQuantities.map((n) => n.matchedText).join(', ')
                    : 'None'}
                </p>
                <p>
                  Hinglish cues:{' '}
                  {analysis.preAnalysis.hinglishExpressions.length > 0
                    ? analysis.preAnalysis.hinglishExpressions
                        .map((h) => `${h.matchedText} (${h.englishEquivalent})`)
                        .join(', ')
                    : 'None'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Contradictions & Scope Tensions Callout */}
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

      {/* Signature Split-Screen Verification Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 rounded-md border border-slate-200 bg-white overflow-hidden">
        {/* LEFT: Verbatim Original Client Request (Archival Paper Margin) */}
        <section className="lg:col-span-5 bg-[#fcfbf8] border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:sticky lg:top-14 lg:max-h-[calc(100vh-5rem)]">
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Original client request
              </h2>
              <p className="text-[11px] text-slate-500">
                Exact wording · Click a highlight to reveal its finding
              </p>
            </div>

            <div className="flex items-center gap-1 text-[11px]">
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
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                    overlayMode === m.id
                      ? 'bg-[#0b1628] text-white'
                      : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={sourceContainerRef}
            className="brief-scroll flex-1 overflow-y-auto px-6 py-5 text-[15px] leading-[1.85] text-slate-900 whitespace-pre-wrap break-words"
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

              const kinds = new Set(seg.coveringSpans.map((s) => s.kind));
              let baseClasses = 'rounded-[2px] px-0.5 transition-colors ';
              if (kinds.has('CUSTOM')) {
                baseClasses += 'bg-teal-200/80 text-slate-950 ring-2 ring-[#0b1628] ';
              } else if (kinds.has('ALERT')) {
                baseClasses +=
                  'bg-rose-100/85 text-rose-950 underline decoration-rose-600 decoration-2 underline-offset-4 ';
              } else if (kinds.has('EXCLUSION')) {
                baseClasses +=
                  'bg-slate-200/75 text-slate-900 underline decoration-rose-600 decoration-dashed underline-offset-4 ';
              } else if (kinds.has('UNCLEAR') || kinds.has('VAGUE')) {
                baseClasses +=
                  'bg-amber-100/80 text-amber-950 underline decoration-amber-600 decoration-2 underline-offset-4 ';
              } else if (kinds.has('NEGATION')) {
                baseClasses += 'bg-rose-50 text-rose-900 border-b border-rose-400 ';
              } else {
                baseClasses +=
                  'bg-teal-50/90 text-teal-950 underline decoration-teal-600 decoration-2 underline-offset-4 ';
              }

              if (isActive) {
                baseClasses += 'ring-2 ring-[#0b1628] bg-teal-100 text-slate-950 ';
              }

              const hasClickableReq = seg.coveringSpans.some((s) => s.requirementId);
              const tooltip = seg.coveringSpans.map((s) => s.label).join(' · ');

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

          <div className="border-t border-slate-200 px-5 py-2.5 text-xs bg-white">
            {selectedRequirement ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <Eye className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                  <span className="truncate font-medium text-slate-800">
                    {selectedRequirement.title}
                  </span>
                  <span className="font-mono-code text-[11px] text-slate-500 shrink-0">
                    {selectedRequirement.evidence.startIndex !== null
                      ? `[${selectedRequirement.evidence.startIndex}–${selectedRequirement.evidence.endIndex}]`
                      : '(absent)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomInspectionSpan(null);
                    onSelectRequirement(null);
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-900 underline cursor-pointer shrink-0"
                >
                  Clear
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-teal-600" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Unclear
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-500" />
                  Exclusion
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-600" />
                  Alert / conflict
                </span>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: Editorial Requirement Ledger (Clean Dividers, Not Card Grid) */}
        <section className="lg:col-span-7 bg-white">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-[#fcfbf8]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Requirement verification ({filteredRequirements.length})
            </h2>
            <span className="text-[11px] text-slate-500">
              Click any requirement to highlight its source phrase
            </span>
          </div>

          {filteredRequirements.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No findings match this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredRequirements.map((req) => {
                const isSelected = req.id === selectedRequirementId;
                const isAlert =
                  req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
                  req.reviewStatus === 'POLARITY_ALERT';
                const hasVerifiableEvidence =
                  req.evidence.verified &&
                  req.evidence.method !== 'NO_RELIABLE_MATCH' &&
                  req.evidence.method !== 'NOT_APPLICABLE';

                const leftBorderClass = isAlert
                  ? 'border-l-rose-600'
                  : req.isExclusion
                    ? 'border-l-slate-400'
                    : req.classification === 'CONFIRMED'
                      ? 'border-l-teal-600'
                      : req.classification === 'UNCLEAR'
                        ? 'border-l-amber-500'
                        : 'border-l-rose-500';

                const clarificationHint =
                  req.ambiguityReason ??
                  req.missingDecision ??
                  questionByReqId.get(req.id) ??
                  null;

                return (
                  <article
                    key={req.id}
                    ref={(el) => {
                      cardRefs.current[req.id] = el;
                    }}
                    className={`border-l-[3px] ${leftBorderClass} transition-colors ${
                      isSelected ? 'bg-teal-50/35' : 'bg-white hover:bg-slate-50/60'
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectRow(req)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectRow(req);
                        }
                      }}
                      className="px-5 py-4 cursor-pointer space-y-2.5"
                    >
                      {/* Top Metadata Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <ClassificationBadge
                            classification={req.classification}
                            isExclusion={req.isExclusion}
                          />
                          <span className="text-slate-300">·</span>
                          <span className="text-xs font-medium text-slate-600">{req.category}</span>
                          {(req.classification !== 'CONFIRMED' ||
                            req.priority === 'HIGH' ||
                            req.reviewStatus !== 'VERIFIED') && (
                            <>
                              <span className="text-slate-300">·</span>
                              <PriorityBadge priority={req.priority} />
                            </>
                          )}
                          <TemporalTag scope={req.temporalScope} isExclusion={req.isExclusion} />
                          <ReviewStatusTag status={req.reviewStatus} />
                        </div>

                        <span className="font-mono-code text-[10px] tracking-wide text-slate-400">
                          {isSelected ? 'ACTIVE IN SOURCE' : 'LOCATE'}
                        </span>
                      </div>

                      {/* Title & Explanation */}
                      <div>
                        <h3 className="text-[15px] font-semibold text-slate-950">{req.title}</h3>
                        <p className="text-[13.5px] leading-relaxed text-slate-600 mt-0.5">
                          {req.explanation}
                        </p>
                      </div>

                      {/* Evidence Signature Block */}
                      <div className="rounded border border-slate-200/90 bg-[#fcfbf8] px-3.5 py-2.5 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Source evidence
                          </span>
                          <EvidenceMethodBadge
                            method={req.evidence.method}
                            similarity={req.evidence.similarity}
                          />
                        </div>

                        {req.evidence.matchedText ? (
                          <div className="space-y-1">
                            <blockquote className="font-mono-code text-xs text-slate-900 border-l-2 border-teal-600 pl-2.5 py-0.5">
                              &ldquo;{req.evidence.matchedText}&rdquo;
                            </blockquote>
                            {req.evidence.proposedQuote &&
                              req.evidence.proposedQuote !== req.evidence.matchedText && (
                                <p className="text-[11px] text-slate-500">
                                  AI proposed phrase:{' '}
                                  <span className="font-mono-code">
                                    &ldquo;{req.evidence.proposedQuote}&rdquo;
                                  </span>
                                </p>
                              )}
                          </div>
                        ) : req.evidence.proposedQuote ? (
                          <p className="text-xs text-rose-800">
                            AI proposed phrase not found in original text:{' '}
                            <span className="font-mono-code">
                              &ldquo;{req.evidence.proposedQuote}&rdquo;
                            </span>
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 italic">
                            Not stated in the original client request.
                          </p>
                        )}
                      </div>

                      {/* Clarification / Guardrail Reason */}
                      {(clarificationHint && req.classification !== 'CONFIRMED') && (
                        <p className="text-xs leading-relaxed text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {req.classification === 'MISSING'
                              ? 'Missing decision: '
                              : 'Suggested clarification: '}
                          </span>
                          {clarificationHint}
                        </p>
                      )}

                      {req.classificationOverridden && req.overrideReason && (
                        <div className="flex items-start gap-2 rounded border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs text-rose-900">
                          <ShieldAlert className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                          <span>
                            <strong>
                              Guardrail review (AI proposed {req.proposedClassification}):{' '}
                            </strong>
                            {req.overrideReason}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Subtle Human Decision Row */}
                    <div className="px-5 py-2 border-t border-slate-100 bg-[#fcfbf8]/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500">Human decision:</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onHumanUpdateRequirement(req.id, { reviewStatus: 'USER_APPROVED' })
                          }
                          className={`rounded border px-2 py-0.5 font-medium cursor-pointer ${
                            req.reviewStatus === 'USER_APPROVED'
                              ? 'border-teal-700 bg-teal-50 text-teal-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          Approve
                        </button>

                        <button
                          type="button"
                          disabled={!hasVerifiableEvidence}
                          title={
                            hasVerifiableEvidence
                              ? 'Confirm requirement backed by verified quotation'
                              : 'Cannot confirm without verifiable source evidence — add manual notes in Project Brief'
                          }
                          onClick={() =>
                            onHumanUpdateRequirement(req.id, {
                              classification: 'CONFIRMED',
                              isExclusion: false,
                              reviewStatus: 'USER_EDITED',
                            })
                          }
                          className={`rounded border px-2 py-0.5 font-medium ${
                            !hasVerifiableEvidence
                              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                              : req.classification === 'CONFIRMED' && !req.isExclusion
                                ? 'border-teal-300 bg-teal-50 text-teal-900 cursor-pointer'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 cursor-pointer'
                          }`}
                        >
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
                          className={`rounded border px-2 py-0.5 font-medium cursor-pointer ${
                            req.classification === 'UNCLEAR'
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
                          className={`rounded border px-2 py-0.5 font-medium cursor-pointer ${
                            req.classification === 'MISSING'
                              ? 'border-rose-300 bg-rose-50 text-rose-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
                          className={`rounded border px-2 py-0.5 font-medium ${
                            !hasVerifiableEvidence
                              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                              : req.isExclusion
                                ? 'border-rose-300 bg-rose-50 text-rose-900 cursor-pointer'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 cursor-pointer'
                          }`}
                        >
                          Exclusion
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
