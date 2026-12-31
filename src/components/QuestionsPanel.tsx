'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboardWithFallback } from '@/lib/clipboard';
import type { ClarificationQuestion, Priority } from '@/lib/types';
import { PriorityBadge } from './StatusBadge';

interface QuestionsPanelProps {
  projectLabel: string;
  questions: ClarificationQuestion[];
  onUpdateQuestionText: (id: string, text: string) => void;
  onInspectRequirement: (requirementId: string) => void;
  onOpenCommunicationAssistant?: () => void;
}

export function QuestionsPanel({
  projectLabel,
  questions,
  onUpdateQuestionText,
  onInspectRequirement,
  onOpenCommunicationAssistant,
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
    const header = `Hi,\n\nBefore we finalise scope for ${projectLabel}, could you clarify a few points so we align on deliverables and timeline?\n`;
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
    <div className="mx-auto max-w-4xl space-y-3.5 animate-reveal">
      {/* Header & Copy Controls */}
      <div className="flex flex-wrap items-end justify-between gap-2.5 border-b border-slate-200 pb-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-medium text-slate-950">
            Client clarification questions ({questions.length})
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Prioritised by scope impact. Edit wording if needed or open Message/Email drafts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {copyFailed && (
            <span className="text-[11px] font-medium text-rose-700">
              Clipboard blocked — copy manually.
            </span>
          )}

          <div className="flex items-center gap-1 text-xs mr-1">
            {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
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
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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
            className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d655e] disabled:opacity-40 cursor-pointer"
          >
            {copiedId === 'ALL' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedId === 'ALL' ? 'Copied All Questions' : 'Copy All Questions'}
          </button>

          {onOpenCommunicationAssistant && (
            <button
              type="button"
              onClick={onOpenCommunicationAssistant}
              className="inline-flex items-center gap-1.5 rounded bg-[#0a1628] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#132540] cursor-pointer"
            >
              Draft Message / Email →
            </button>
          )}
        </div>
      </div>

      {/* Bounded Scrollable Question List */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-sm border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No clarification questions in this priority filter.
        </div>
      ) : (
        <div className="rounded-sm border border-slate-200 bg-white divide-y divide-slate-200 lg:max-h-[calc(100vh-12.5rem)] overflow-y-auto brief-scroll">
          {filteredQuestions.map((q, idx) => {
            const isChecked = selectedIds.has(q.id);
            const borderColor =
              q.priority === 'HIGH'
                ? 'border-l-rose-600'
                : q.priority === 'MEDIUM'
                  ? 'border-l-amber-500'
                  : 'border-l-slate-300';

            return (
              <div
                key={q.id}
                className={`p-3.5 border-l-[3px] ${borderColor} ${
                  isChecked ? 'bg-white' : 'bg-slate-50/70 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelect(q.id)}
                    aria-label={`Select question ${idx + 1}`}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-code text-[11px] font-semibold text-slate-400">
                          Q{idx + 1}
                        </span>
                        <PriorityBadge priority={q.priority} />
                        <span className="text-slate-300">·</span>
                        <span className="text-[11px] text-slate-500">
                          {q.sourceOrigin.replace('_', ' ').toLowerCase()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyText(q.question, q.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {copiedId === q.id ? (
                          <Check className="h-3.5 w-3.5 text-teal-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === q.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={q.question}
                      onChange={(e) => onUpdateQuestionText(q.id, e.target.value)}
                      aria-label={`Question ${idx + 1} text`}
                      className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                    />

                    <div className="space-y-1 text-xs text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-800">
                          Decision needing clarification:{' '}
                        </span>
                        {q.relatedRequirementId ? (
                          <button
                            type="button"
                            onClick={() => onInspectRequirement(q.relatedRequirementId!)}
                            className="text-left font-medium text-teal-800 hover:underline cursor-pointer break-words max-w-full"
                          >
                            {q.relatedRequirementTitle} →
                          </button>
                        ) : (
                          <span className="text-slate-800 break-words max-w-full">
                            {q.relatedRequirementTitle}
                          </span>
                        )}
                      </p>

                      <p>
                        <span className="font-semibold text-slate-800">Why it matters: </span>
                        {q.whyItMatters}
                      </p>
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
