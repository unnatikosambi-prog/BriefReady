'use client';

import React, { useState } from 'react';
import { Check, Copy, Download, Lock, Pencil, Printer } from 'lucide-react';
import { copyToClipboardWithFallback } from '@/lib/clipboard';
import {
  formatBriefSectionAsText,
  formatCompleteBriefAsMarkdown,
} from '@/lib/output/brief';
import type { BriefSectionKey, ProjectBrief } from '@/lib/types';

interface BriefEditorPanelProps {
  brief: ProjectBrief;
  onUpdateProjectLabel: (label: string) => void;
  onUpdateSectionNotes: (key: BriefSectionKey, notes: string) => void;
  onInspectRequirement: (requirementId: string) => void;
}

export function BriefEditorPanel({
  brief,
  onUpdateProjectLabel,
  onUpdateSectionNotes,
  onInspectRequirement,
}: BriefEditorPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState<boolean>(false);

  const copyToClipboard = async (content: string, key: string) => {
    const ok = await copyToClipboardWithFallback(content);
    if (ok) {
      setCopyFailed(false);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    } else {
      setCopyFailed(true);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatCompleteBriefAsMarkdown(brief);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (brief.projectLabel || 'briefready-project-brief')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `${slug || 'project-brief'}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="no-print rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Editable Project Brief</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Client-stated facts remain isolated from your edits. Unspecified fields read &ldquo;To be confirmed.&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {copyFailed && (
            <span className="text-[11px] font-medium text-rose-700">
              Clipboard blocked — use Export .md
            </span>
          )}
          <button
            type="button"
            onClick={() => copyToClipboard(formatCompleteBriefAsMarkdown(brief), 'COMPLETE')}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
          >
            {copiedKey === 'COMPLETE' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedKey === 'COMPLETE' ? 'Copied Complete Brief' : 'Copy Complete Brief'}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export .md
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Document Sheet */}
      <article className="mx-auto max-w-4xl rounded-lg border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Document Header */}
        <header className="border-b border-slate-200 bg-[#0b1628] px-6 py-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 mb-2">
            <span className="uppercase tracking-wider font-semibold text-teal-400">
              BriefReady • Verified Project Brief Draft
            </span>
            <span className="font-mono-code">Model: {brief.modelUsed}</span>
          </div>
          <input
            type="text"
            value={brief.projectLabel}
            onChange={(e) => onUpdateProjectLabel(e.target.value)}
            aria-label="Brief document title"
            className="w-full bg-transparent text-xl font-bold text-white border-b border-transparent hover:border-slate-600 focus:border-teal-400 focus:outline-none pb-0.5"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>Domain: {brief.domain}</span>
            <span>•</span>
            <span>
              Generated:{' '}
              {new Date(brief.generatedAt).toLocaleDateString('en-US', {
                dateStyle: 'medium',
              })}
            </span>
          </div>
        </header>

        {/* 10 Brief Sections */}
        <div className="divide-y divide-slate-200">
          {brief.sections.map((section) => {
            const hasFacts = section.clientStatedFacts.length > 0;
            const isExclusionSection = section.key === 'explicitExclusions';
            const isPendingSection = section.key === 'pendingDecisions';

            return (
              <section key={section.key} className="p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{section.title}</h3>
                    <p className="text-xs text-slate-500">{section.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyToClipboard(formatBriefSectionAsText(section), section.key)}
                    className="no-print inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedKey === section.key ? (
                      <Check className="h-3 w-3 text-teal-700" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedKey === section.key ? 'Copied' : 'Copy Section'}
                  </button>
                </div>

                {/* Verified Client-Stated Facts Box (Clearly separated from User Edits) */}
                <div
                  className={`rounded-md border p-3.5 ${
                    isExclusionSection && hasFacts
                      ? 'border-rose-200 bg-rose-50/40'
                      : isPendingSection && hasFacts
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    <Lock className="h-3 w-3" />
                    <span>Client-Stated (Verified Source Facts)</span>
                  </div>

                  {hasFacts ? (
                    <ul className="space-y-2 text-xs text-slate-800">
                      {section.clientStatedFacts.map((fact) => (
                        <li key={fact.id} className="leading-relaxed">
                          <span className="font-medium text-slate-900">• {fact.text}</span>
                          {fact.sourceQuote && (
                            <span className="block pl-3 mt-0.5 font-mono-code text-[11px] text-slate-500">
                              Source: &ldquo;{fact.sourceQuote}&rdquo;
                              {fact.requirementId && (
                                <button
                                  type="button"
                                  onClick={() => onInspectRequirement(fact.requirementId!)}
                                  className="no-print ml-2 font-sans font-medium text-teal-700 hover:underline cursor-pointer"
                                >
                                  (view evidence)
                                </button>
                              )}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs italic text-slate-500">{section.fallbackText}</p>
                  )}
                </div>

                {/* Freelancer Editable Notes Box */}
                <div>
                  <label
                    htmlFor={`brief-edit-${section.key}`}
                    className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Pencil className="h-3 w-3 text-teal-700" />
                      User Edits &amp; Working Notes (Separate from original client statement)
                    </span>
                    {section.userNotes.trim() && (
                      <span className="text-[10px] font-semibold text-teal-700 uppercase">
                        Edited
                      </span>
                    )}
                  </label>
                  <textarea
                    id={`brief-edit-${section.key}`}
                    rows={2}
                    value={section.userNotes}
                    onChange={(e) => onUpdateSectionNotes(section.key, e.target.value)}
                    placeholder="Add agreed clarifications, freelancer scope notes, or decisions confirmed with the client..."
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </section>
            );
          })}
        </div>
      </article>
    </div>
  );
}
