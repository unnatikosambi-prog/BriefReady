'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { copyToClipboardWithFallback } from '@/lib/clipboard';
import type { ClarificationQuestion, Priority } from '@/lib/types';
import { PriorityBadge } from './StatusBadge';

interface QuestionsPanelProps {
  projectLabel: string;
  questions: ClarificationQuestion[];
  onUpdateQuestionText: (id: string, text: string) => void;
  onInspectRequirement: (requirementId: string) => void;
}

export function QuestionsPanel({
  projectLabel,
  questions,
  onUpdateQuestionText,
  onInspectRequirement,
}: QuestionsPanelProps) {
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | Priority>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(questions.map((q) => q.id))
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState<boolean>(false);

  const filteredQuestions = useMemo(() => {
    if (priorityFilter === 'ALL') return questions;
    return questions.filter((q) => q.priority === priorityFilter);
  }, [questions, priorityFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatQuestionsForClient = (list: ClarificationQuestion[]): string => {
    const header = `Hi,\n\nBefore we finalise scope for ${projectLabel}, could you clarify a few quick points so we align on deliverables and timeline?\n`;
    const body = list
      .map((q, idx) => `${idx + 1}. [${q.priority}] ${q.question}`)
      .join('\n');
    return `${header}\n${body}\n\nThank you!`;
  };

  const copyText = async (text: string, label: string) => {
    const ok = await copyToClipboardWithFallback(text);
    if (ok) {
      setCopyFailed(false);
      setCopiedId(label);
      setTimeout(() => setCopiedId((curr) => (curr === label ? null : curr)), 2000);
    } else {
      setCopyFailed(true);
    }
  };

  const selectedQuestions = questions.filter((q) => selectedIds.has(q.id));

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Prioritised Client Clarification Questions ({questions.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every question traces directly to an ambiguity, missing decision, contradiction, or domain checklist gap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {copyFailed && (
            <span className="text-[11px] font-medium text-rose-700">
              Clipboard permission blocked — copy text manually.
            </span>
          )}
          <div className="flex items-center gap-1 rounded border border-slate-200 bg-slate-50 p-0.5">
            {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`rounded px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  priorityFilter === p
                    ? 'bg-[#0b1628] text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={selectedQuestions.length === 0}
            onClick={() => copyText(formatQuestionsForClient(selectedQuestions), 'SELECTED')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            {copiedId === 'SELECTED' ? (
              <Check className="h-3.5 w-3.5 text-teal-700" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedId === 'SELECTED'
              ? 'Copied Selected'
              : `Copy Selected (${selectedQuestions.length})`}
          </button>

          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => copyText(formatQuestionsForClient(questions), 'ALL')}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-40 cursor-pointer"
          >
            {copiedId === 'ALL' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedId === 'ALL' ? 'Copied All Questions' : 'Copy All Questions'}
          </button>
        </div>
      </div>

      {/* Question Cards */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No clarification questions in this priority filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredQuestions.map((q, idx) => {
            const isChecked = selectedIds.has(q.id);
            return (
              <div
                key={q.id}
                className={`rounded-lg border bg-white p-4 transition-colors ${
                  isChecked ? 'border-slate-300' : 'border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelect(q.id)}
                    aria-label={`Select question ${idx + 1}`}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-code text-[11px] font-semibold text-slate-400">
                          Q{idx + 1}
                        </span>
                        <PriorityBadge priority={q.priority} />
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {q.sourceOrigin.replace('_', ' ')}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyText(q.question, q.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        {copiedId === q.id ? (
                          <Check className="h-3 w-3 text-teal-700" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === q.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={q.question}
                      onChange={(e) => onUpdateQuestionText(q.id, e.target.value)}
                      aria-label={`Question ${idx + 1} text`}
                      className="w-full rounded border border-slate-200 bg-[#fcfcfd] px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-700">Why it matters: </span>
                        {q.whyItMatters}
                      </p>

                      {q.relatedRequirementId ? (
                        <button
                          type="button"
                          onClick={() => onInspectRequirement(q.relatedRequirementId!)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline cursor-pointer shrink-0"
                        >
                          <Link2 className="h-3 w-3" />
                          {q.relatedRequirementTitle}
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500 shrink-0">
                          Relates to: {q.relatedRequirementTitle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
