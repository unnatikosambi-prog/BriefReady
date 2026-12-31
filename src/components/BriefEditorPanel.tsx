'use client';

import React, { useMemo, useRef, useState } from 'react';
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

const CONFIRMED_KEYS = new Set<BriefSectionKey>([
  'projectOverview',
  'confirmedObjectives',
  'confirmedDeliverables',
  'confirmedFunctionality',
  'designRequirements',
  'constraintsAndExclusions',
  'deadlineAndMilestones',
  'responsibilities',
  'acceptanceCriteria',
]);

export function BriefEditorPanel({
  brief,
  onUpdateProjectLabel,
  onUpdateSectionNotes,
  onInspectRequirement,
}: BriefEditorPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState<boolean>(false);
  const [sectionFilter, setSectionFilter] = useState<'ALL' | 'CONFIRMED' | 'OPEN'>('ALL');
  const [activeKey, setActiveKey] = useState<BriefSectionKey>('projectOverview');
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const visibleSections = useMemo(() => {
    if (sectionFilter === 'ALL') return brief.sections;
    if (sectionFilter === 'CONFIRMED') {
      return brief.sections.filter((s) => CONFIRMED_KEYS.has(s.key));
    }
    return brief.sections.filter((s) => !CONFIRMED_KEYS.has(s.key));
  }, [brief.sections, sectionFilter]);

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

  const jumpToSection = (key: BriefSectionKey) => {
    setActiveKey(key);
    if (sectionFilter !== 'ALL') setSectionFilter('ALL');
    requestAnimationFrame(() => {
      sectionRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="space-y-3 animate-reveal">
      {/* Compact Document Actions Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3">
        <div className="text-xs text-slate-600">
          Verified client facts stay isolated from your edits. Unresolved fields read{' '}
          <span className="font-medium text-slate-900">&ldquo;To be confirmed.&rdquo;</span>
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
            className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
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

      {/* Two-Column Document Outline + Scroll-Bounded Sheet (Zero Window-Scroll Fatigue) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Outline Index */}
        <aside
          aria-label="Brief section index"
          className="no-print lg:col-span-4 border border-slate-200 bg-white flex flex-col lg:h-[calc(100vh-12.5rem)] lg:min-h-[400px]"
        >
          <div className="p-2.5 border-b border-slate-200 bg-[#fcfbf8] flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'ALL', label: `All (${brief.sections.length})` },
                { id: 'CONFIRMED', label: 'Agreed scope' },
                { id: 'OPEN', label: 'Open / Future' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionFilter(tab.id)}
                className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  sectionFilter === tab.id
                    ? 'bg-[#0a1628] text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <nav className="flex-1 overflow-y-auto brief-scroll divide-y divide-slate-100">
            {brief.sections.map((section) => {
              const factCount = section.clientStatedFacts.length;
              const isEdited = Boolean(section.userNotes.trim());
              const isCurrent = activeKey === section.key;

              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => jumpToSection(section.key)}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isCurrent ? 'bg-teal-50/70 text-slate-950 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="truncate">{section.title}</span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {isEdited && (
                      <span className="text-[10px] font-semibold uppercase text-teal-800">
                        Note
                      </span>
                    )}
                    <span
                      className={`font-mono-code text-[10px] px-1.5 py-0.5 rounded ${
                        factCount > 0
                          ? 'bg-teal-50 text-teal-900 border border-teal-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {factCount > 0 ? `${factCount}` : 'TBC'}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Editorial Document Sheet */}
        <article className="lg:col-span-8 rounded-sm border border-slate-200 bg-white px-5 sm:px-7 py-5 space-y-5 lg:h-[calc(100vh-12.5rem)] lg:min-h-[400px] overflow-y-auto brief-scroll">
          {/* Document Masthead */}
          <header className="border-b border-slate-200 pb-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-slate-500">
              <span className="font-semibold text-teal-800">
                Project Brief Draft{brief.contextNote ? ` · ${brief.contextNote}` : ''}
              </span>
              <span className="font-mono-code">{brief.domain}</span>
            </div>

            <input
              type="text"
              value={brief.projectLabel}
              onChange={(e) => onUpdateProjectLabel(e.target.value)}
              aria-label="Brief document title"
              className="font-display w-full bg-transparent text-2xl font-medium tracking-tight text-slate-950 border-b border-transparent hover:border-slate-200 focus:border-teal-700 focus:outline-none py-0.5"
            />

            <p className="text-[11px] text-slate-500">
              Generated{' '}
              {new Date(brief.generatedAt).toLocaleDateString('en-US', {
                dateStyle: 'medium',
              })}{' '}
              · Unverified assumptions are never promoted to confirmed facts.
            </p>
          </header>

          {/* Compact Editorial Sections */}
          <div className="divide-y divide-slate-200">
            {visibleSections.map((section) => {
              const hasFacts = section.clientStatedFacts.length > 0;
              const isPending = section.key === 'pendingDecisions';

              return (
                <section
                  key={section.key}
                  ref={(el) => {
                    sectionRefs.current[section.key] = el;
                  }}
                  className="py-4 first:pt-0 last:pb-0 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-950">{section.title}</h2>
                      <p className="text-[11px] text-slate-500">{section.subtitle}</p>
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
                  <div className="pl-3 border-l-2 border-slate-200 space-y-1.5">
                    {hasFacts ? (
                      <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-800">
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
                              <span className="block mt-0.5 font-mono-code text-[11px] text-slate-500">
                                Source: &ldquo;{fact.sourceQuote}&rdquo;
                                {fact.requirementId && (
                                  <button
                                    type="button"
                                    onClick={() => onInspectRequirement(fact.requirementId!)}
                                    className="no-print ml-2 font-sans text-[11px] font-medium text-teal-800 hover:underline cursor-pointer"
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
                      <p className="text-[13px] italic text-slate-500">{section.fallbackText}</p>
                    )}
                  </div>

                  {/* Compact Working Notes */}
                  <div className="pt-0.5">
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={`brief-edit-${section.key}`}
                        className="text-[10px] font-medium uppercase tracking-wider text-slate-500"
                      >
                        User notes &amp; edits
                      </label>
                      {section.userNotes.trim() && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-800">
                          Edited
                        </span>
                      )}
                    </div>
                    <textarea
                      id={`brief-edit-${section.key}`}
                      rows={section.userNotes.trim() ? 2 : 1}
                      value={section.userNotes}
                      onChange={(e) => onUpdateSectionNotes(section.key, e.target.value)}
                      placeholder="Add agreed decisions or notes..."
                      className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-2.5 py-1.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                    />
                  </div>
                </section>
              );
            })}
          </div>
        </article>
      </div>
    </div>
  );
}
