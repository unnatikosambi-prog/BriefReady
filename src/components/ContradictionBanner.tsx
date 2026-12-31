'use client';

import React from 'react';
import { AlertOctagon, Scale } from 'lucide-react';
import type { ContradictionOrTension } from '@/lib/types';

interface ContradictionBannerProps {
  items: ContradictionOrTension[];
  onInspectSpan: (startIndex: number | null, endIndex: number | null, linkedReqId?: string) => void;
  onJumpToQuestions: () => void;
}

export function ContradictionBanner({
  items,
  onInspectSpan,
  onJumpToQuestions,
}: ContradictionBannerProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Contradiction and scope-tension review"
      className="space-y-3 mb-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
          Contradiction &amp; Scope-Tension Review ({items.length})
        </h2>
        <button
          type="button"
          onClick={onJumpToQuestions}
          className="text-xs font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2 cursor-pointer"
        >
          View linked clarification questions
        </button>
      </div>

      {items.map((item) => {
        const isContradiction = item.kind === 'CONTRADICTION';
        return (
          <div
            key={item.id}
            className={`rounded-lg border p-4 ${
              isContradiction
                ? 'border-rose-300 bg-rose-50/70'
                : 'border-amber-300 bg-amber-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                {isContradiction ? (
                  <AlertOctagon className="h-4 w-4 text-rose-700 shrink-0" />
                ) : (
                  <Scale className="h-4 w-4 text-amber-700 shrink-0" />
                )}
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                    isContradiction
                      ? 'bg-rose-700 text-white'
                      : 'bg-amber-700 text-white'
                  }`}
                >
                  {isContradiction ? 'Logical Contradiction' : 'Scope Tension'}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
              </div>
              <span className="text-[11px] font-medium text-slate-600">
                Requires client decision
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-700 mb-3">{item.explanation}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-3">
              {[item.statementA, item.statementB].map((stmt, idx) => {
                const clickable =
                  stmt.evidence.startIndex !== null && stmt.evidence.endIndex !== null;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!clickable}
                    onClick={() =>
                      onInspectSpan(
                        stmt.evidence.startIndex,
                        stmt.evidence.endIndex,
                        item.affectedRequirementIds[0]
                      )
                    }
                    className={`rounded border bg-white p-2.5 text-left transition-colors ${
                      clickable
                        ? 'border-slate-300 hover:border-teal-600 cursor-pointer'
                        : 'border-slate-200 cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {stmt.label}
                      </span>
                      {clickable && (
                        <span className="text-[10px] font-medium text-teal-700">
                          Highlight in source
                        </span>
                      )}
                    </div>
                    <p className="font-mono-code text-xs text-slate-900">
                      &ldquo;{stmt.quote}&rdquo;
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded border border-slate-200/80 bg-white/80 px-3 py-2 text-xs text-slate-800">
              <span className="font-semibold text-slate-900 mr-1.5">Clarification question:</span>
              {item.clarificationQuestion}
            </div>
          </div>
        );
      })}
    </section>
  );
}
