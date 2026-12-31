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
      <span className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-slate-800 uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
        Confirmed Exclusion
      </span>
    );
  }

  const styles: Record<Classification, string> = {
    CONFIRMED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    UNCLEAR: 'border-amber-200 bg-amber-50 text-amber-800',
    MISSING: 'border-rose-200 bg-rose-50 text-rose-800',
  };

  const dots: Record<Classification, string> = {
    CONFIRMED: 'bg-emerald-600',
    UNCLEAR: 'bg-amber-600',
    MISSING: 'bg-rose-600',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${styles[classification]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[classification]}`} />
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
      label: 'Exact Match',
      cls: 'border-teal-200 bg-teal-50 text-teal-800',
    },
    NORMALISED: {
      label: `Normalised (${pct}%)`,
      cls: 'border-teal-200 bg-teal-50/70 text-teal-800',
    },
    TYPO_TOLERANT: {
      label: `Fuzzy / Typo (${pct}%)`,
      cls: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    HINGLISH_AWARE: {
      label: `Hinglish-Aware (${pct}%)`,
      cls: 'border-sky-200 bg-sky-50 text-sky-800',
    },
    NO_RELIABLE_MATCH: {
      label: 'No Reliable Match',
      cls: 'border-rose-300 bg-rose-50 text-rose-800',
    },
    NOT_APPLICABLE: {
      label: 'No Source Expected',
      cls: 'border-slate-200 bg-slate-50 text-slate-600',
    },
  };

  const { label, cls } = config[method];
  return (
    <span
      className={`font-mono-code inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const styles: Record<Priority, string> = {
    HIGH: 'border-rose-200 bg-rose-50 text-rose-700',
    MEDIUM: 'border-amber-200 bg-amber-50 text-amber-700',
    LOW: 'border-slate-200 bg-slate-100 text-slate-600',
  };

  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${styles[priority]}`}
    >
      {priority}
    </span>
  );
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
    <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
      {map[scope]}
    </span>
  );
}

export function ReviewStatusTag({ status }: { status: ReviewStatus }) {
  if (status === 'VERIFIED') return null;
  const styles: Record<Exclude<ReviewStatus, 'VERIFIED'>, { label: string; cls: string }> = {
    NEEDS_REVIEW: {
      label: 'Needs Review',
      cls: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    FLAGGED_UNSUPPORTED: {
      label: 'Unsupported Quote',
      cls: 'border-rose-300 bg-rose-50 text-rose-800',
    },
    POLARITY_ALERT: {
      label: 'Negation Alert',
      cls: 'border-rose-300 bg-rose-100 text-rose-900',
    },
    USER_APPROVED: {
      label: 'Human Approved',
      cls: 'border-teal-200 bg-teal-50 text-teal-800',
    },
    USER_EDITED: {
      label: 'Human Adjusted',
      cls: 'border-slate-300 bg-slate-100 text-slate-800',
    },
  };

  const { label, cls } = styles[status];
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${cls}`}>
      {label}
    </span>
  );
}
