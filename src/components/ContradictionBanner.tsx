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
      className="rounded-md border border-slate-200 bg-white divide-y divide-slate-200"
    >
      <div className="px-4 py-2.5 bg-[#fcfbf8] flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Contradictions &amp; scope tensions ({items.length})
        </span>
        <button
          type="button"
          onClick={onJumpToQuestions}
          className="text-xs font-medium text-teal-800 hover:underline underline-offset-2 cursor-pointer"
        >
          View clarification questions →
        </button>
      </div>

      {items.map((item) => {
        const isContradiction = item.kind === 'CONTRADICTION';
        return (
          <div
            key={item.id}
            className={`p-4 border-l-[3px] ${
              isContradiction
                ? 'border-l-rose-600 bg-rose-50/30'
                : 'border-l-amber-500 bg-amber-50/30'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              {isContradiction ? (
                <AlertOctagon className="h-4 w-4 text-rose-700 shrink-0" />
              ) : (
                <Scale className="h-4 w-4 text-amber-700 shrink-0" />
              )}
              <span
                className={`text-[11px] font-semibold uppercase tracking-wide ${
                  isContradiction ? 'text-rose-800' : 'text-amber-900'
                }`}
              >
                {isContradiction ? 'Logical Contradiction' : 'Scope Tension'}
              </span>
              <span className="text-slate-300">·</span>
              <h3 className="text-sm font-semibold text-slate-950">{item.title}</h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-700 mb-3">{item.explanation}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-2.5">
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
                    className={`rounded border bg-white px-3 py-2 text-left transition-colors ${
                      clickable
                        ? 'border-slate-300 hover:border-teal-700 cursor-pointer'
                        : 'border-slate-200 cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {stmt.label}
                      </span>
                      {clickable && (
                        <span className="text-[11px] font-medium text-teal-800">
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

            <p className="text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Suggested clarification: </span>
              {item.clarificationQuestion}
            </p>
          </div>
        );
      })}
    </section>
  );
}
