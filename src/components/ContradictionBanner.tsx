'use client';

import React, { useState } from 'react';
import { AlertOctagon, ChevronDown, ChevronUp, Scale } from 'lucide-react';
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
  const [expanded, setExpanded] = useState(true);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Contradiction and scope-tension review"
      className="border border-slate-200 bg-white divide-y divide-slate-200"
    >
      <div className="px-4 py-2 bg-[#fcfbf8] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-800">
            Contradictions &amp; scope tensions ({items.length})
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-500">
            — Conflicting statements preserved without silent resolution
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onJumpToQuestions}
            className="text-xs font-medium text-teal-800 hover:underline underline-offset-2 cursor-pointer"
          >
            View clarification questions →
          </button>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
          >
            <span>{expanded ? 'Collapse' : 'Expand'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="max-h-44 overflow-y-auto brief-scroll divide-y divide-slate-200">
          {items.map((item) => {
            const isContradiction = item.kind === 'CONTRADICTION';
            return (
              <div
                key={item.id}
                className={`px-4 py-2.5 border-l-[3px] space-y-2 ${
                  isContradiction
                    ? 'border-l-rose-600 bg-rose-50/30'
                    : 'border-l-amber-500 bg-amber-50/30'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {isContradiction ? (
                    <AlertOctagon className="h-3.5 w-3.5 text-rose-700 shrink-0" />
                  ) : (
                    <Scale className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                  )}
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${
                      isContradiction ? 'text-rose-800' : 'text-amber-900'
                    }`}
                  >
                    {isContradiction ? 'Logical Contradiction' : 'Scope Tension'}
                  </span>
                  <span className="text-slate-300">·</span>
                  <h3 className="text-xs font-semibold text-slate-950">{item.title}</h3>
                  <span className="text-xs text-slate-600 hidden lg:inline">— {item.explanation}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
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
                        className={`rounded border bg-white px-2.5 py-1.5 text-left transition-colors ${
                          clickable
                            ? 'border-slate-300 hover:border-teal-700 cursor-pointer'
                            : 'border-slate-200 cursor-default'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            {stmt.label}
                          </span>
                          {clickable && (
                            <span className="text-[11px] font-medium text-teal-800">
                              Highlight in source
                            </span>
                          )}
                        </div>
                        <p className="font-mono-code text-xs text-slate-900 truncate">
                          &ldquo;{stmt.quote}&rdquo;
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
