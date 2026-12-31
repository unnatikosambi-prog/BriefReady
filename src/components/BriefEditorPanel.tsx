'use client';

import React, { useState } from 'react';
import { Check, Copy, Download, Printer } from 'lucide-react';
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
    <div className="mx-auto max-w-3xl space-y-5 animate-reveal">
      {/* Document Actions Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Verified client facts remain separate from your edits. Unresolved fields read{' '}
          <span className="font-medium text-slate-800">&ldquo;To be confirmed.&rdquo;</span>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {copyFailed && (
            <span className="text-[11px] font-medium text-rose-700">
              Clipboard blocked — use Export .md
            </span>
          )}

          <button
            type="button"
            onClick={() => copyToClipboard(formatCompleteBriefAsMarkdown(brief), 'COMPLETE')}
            className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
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
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export .md
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Editorial Document Sheet */}
      <article className="rounded-md border border-slate-200 bg-white px-6 sm:px-10 py-8 sm:py-10 space-y-8">
        {/* Document Masthead */}
        <header className="border-b border-slate-200 pb-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-slate-500">
            <span className="font-semibold text-teal-800">
              Project Brief Draft{brief.contextNote ? ` · ${brief.contextNote}` : ''}
            </span>
            <span className="font-mono-code">
              {brief.domain} · {brief.modelUsed}
            </span>
          </div>

          <input
            type="text"
            value={brief.projectLabel}
            onChange={(e) => onUpdateProjectLabel(e.target.value)}
            aria-label="Brief document title"
            className="font-display w-full bg-transparent text-2xl sm:text-3xl font-medium tracking-tight text-slate-950 border-b border-transparent hover:border-slate-200 focus:border-teal-700 focus:outline-none py-0.5"
          />

          <p className="text-xs text-slate-500">
            Generated{' '}
            {new Date(brief.generatedAt).toLocaleDateString('en-US', {
              dateStyle: 'medium',
            })}{' '}
            · Client-stated entries reflect verified source wording only. Missing decisions are never converted into confirmed scope.
          </p>
        </header>

        {/* Editorial Brief Sections */}
        <div className="divide-y divide-slate-200">
          {brief.sections.map((section) => {
            const hasFacts = section.clientStatedFacts.length > 0;
            const isPending = section.key === 'pendingDecisions';

            return (
              <section key={section.key} className="py-6 first:pt-0 last:pb-0 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-950">{section.title}</h2>
                    <p className="text-xs text-slate-500">{section.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyToClipboard(formatBriefSectionAsText(section), section.key)}
                    className="no-print inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                  >
                    {copiedKey === section.key ? (
                      <Check className="h-3.5 w-3.5 text-teal-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === section.key ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {/* Verified Client-Stated Content */}
                <div className="pl-3.5 border-l-2 border-slate-200 space-y-2">
                  {hasFacts ? (
                    <ul className="space-y-2 text-sm leading-relaxed text-slate-800">
                      {section.clientStatedFacts.map((fact) => (
                        <li key={fact.id}>
                          {fact.isExclusion ? (
                            <span className="inline-block mr-1.5 rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-800 align-middle">
                              Excluded
                            </span>
                          ) : null}
                          <span className={isPending ? 'text-slate-800' : 'text-slate-900'}>
                            {fact.text}
                          </span>
                          {fact.sourceQuote && (
                            <span className="block mt-0.5 font-mono-code text-xs text-slate-500">
                              Source: &ldquo;{fact.sourceQuote}&rdquo;
                              {fact.requirementId && (
                                <button
                                  type="button"
                                  onClick={() => onInspectRequirement(fact.requirementId!)}
                                  className="no-print ml-2 font-sans text-xs font-medium text-teal-800 hover:underline cursor-pointer"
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
                    <p className="text-sm italic text-slate-500">{section.fallbackText}</p>
                  )}
                </div>

                {/* Separate Editable Working Notes */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor={`brief-edit-${section.key}`}
                      className="text-[11px] font-medium text-slate-500"
                    >
                      User notes &amp; edits (kept separate from original request)
                    </label>
                    {section.userNotes.trim() && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-800">
                        Edited
                      </span>
                    )}
                  </div>
                  <textarea
                    id={`brief-edit-${section.key}`}
                    rows={2}
                    value={section.userNotes}
                    onChange={(e) => onUpdateSectionNotes(section.key, e.target.value)}
                    placeholder="Add agreed decisions or freelancer notes here..."
                    className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-3 py-2 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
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
