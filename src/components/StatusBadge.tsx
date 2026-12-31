import React from 'react';
import type {
  Classification,
  EvidenceMethod,
  Priority,
  ReviewStatus,
  TemporalScope,
} from '@/lib/types';

export function ClassificationBadge({
  classification,
  isExclusion = false,
}: {
  classification: Classification;
  isExclusion?: boolean;
}) {
  if (isExclusion && classification === 'CONFIRMED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-800 uppercase">
        <span className="h-2 w-2 rounded-full bg-rose-600" />
        Confirmed Exclusion
      </span>
    );
  }

  const config: Record<Classification, { text: string; dot: string }> = {
    CONFIRMED: { text: 'text-teal-900', dot: 'bg-teal-600' },
    UNCLEAR: { text: 'text-amber-900', dot: 'bg-amber-500' },
    MISSING: { text: 'text-rose-900', dot: 'bg-rose-600' },
  };

  const { text, dot } = config[classification];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase ${text}`}>
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {classification}
    </span>
  );
}

export function EvidenceMethodBadge({
  method,
  similarity,
}: {
  method: EvidenceMethod;
  similarity: number;
}) {
  const pct = Math.round(similarity * 100);
  const config: Record<EvidenceMethod, { label: string; cls: string }> = {
    EXACT: {
      label: 'Exact evidence match',
      cls: 'text-teal-800 border-teal-200 bg-teal-50/70',
    },
    NORMALISED: {
      label: `Normalised match (${pct}%)`,
      cls: 'text-teal-800 border-teal-200 bg-teal-50/50',
    },
    TYPO_TOLERANT: {
      label: `Typo-tolerant match (${pct}%)`,
      cls: 'text-amber-900 border-amber-200 bg-amber-50/70',
    },
    HINGLISH_AWARE: {
      label: `Hinglish-aware match (${pct}%)`,
      cls: 'text-sky-900 border-sky-200 bg-sky-50/70',
    },
    NO_RELIABLE_MATCH: {
      label: 'Unsupported or insufficient evidence',
      cls: 'text-rose-900 border-rose-300 bg-rose-50',
    },
    NOT_APPLICABLE: {
      label: 'Absent from source',
      cls: 'text-slate-600 border-slate-200 bg-slate-50',
    },
  };

  const { label, cls } = config[method];
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const styles: Record<Priority, string> = {
    HIGH: 'text-rose-700',
    MEDIUM: 'text-amber-800',
    LOW: 'text-slate-500',
  };

  const labels: Record<Priority, string> = {
    HIGH: 'High priority',
    MEDIUM: 'Medium priority',
    LOW: 'Low priority',
  };

  return <span className={`text-[11px] font-semibold ${styles[priority]}`}>{labels[priority]}</span>;
}

export function TemporalTag({
  scope,
  isExclusion,
}: {
  scope: TemporalScope;
  isExclusion: boolean;
}) {
  if (isExclusion && scope === 'EXCLUDED') return null;
  if (scope === 'IMMEDIATE' || scope === 'UNSPECIFIED') return null;

  const map: Record<Exclude<TemporalScope, 'IMMEDIATE' | 'UNSPECIFIED'>, string> = {
    FUTURE: 'Future / Phase 2',
    CONDITIONAL: 'Conditional',
    EXCLUDED: 'Excluded',
  };

  return (
    <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
      {map[scope]}
    </span>
  );
}

export function ReviewStatusTag({ status }: { status: ReviewStatus }) {
  if (status === 'VERIFIED') return null;
  const styles: Record<Exclude<ReviewStatus, 'VERIFIED'>, { label: string; cls: string }> = {
    NEEDS_REVIEW: {
      label: 'Review required',
      cls: 'text-amber-800 bg-amber-50 border-amber-200',
    },
    FLAGGED_UNSUPPORTED: {
      label: 'Unsupported quote',
      cls: 'text-rose-800 bg-rose-50 border-rose-300',
    },
    POLARITY_ALERT: {
      label: 'Negation alert',
      cls: 'text-rose-900 bg-rose-100 border-rose-300',
    },
    USER_APPROVED: {
      label: 'Human approved',
      cls: 'text-teal-800 bg-teal-50 border-teal-200',
    },
    USER_EDITED: {
      label: 'Human adjusted',
      cls: 'text-slate-700 bg-slate-100 border-slate-300',
    },
  };

  const { label, cls } = styles[status];
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${cls}`}>
      {label}
    </span>
  );
}
