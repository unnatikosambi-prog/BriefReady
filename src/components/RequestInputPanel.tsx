'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { SAMPLE_REQUESTS, type SampleRequestPreset } from '@/lib/samples';
import { PROJECT_DOMAINS, type ProjectDomain } from '@/lib/types';

export interface AnalysisErrorState {
  code: string;
  message: string;
  modelAttempted?: string;
}

const DOMAIN_LABELS: Record<ProjectDomain, string> = {
  Website: 'Website development',
  'E-commerce': 'E-commerce',
  'Web Application': 'Web application',
  'Mobile Application': 'Mobile application',
  'UI/UX': 'UI/UX design',
  Other: 'Other projects',
};

interface RequestInputPanelProps {
  projectLabel: string;
  onProjectLabelChange: (value: string) => void;
  domain: ProjectDomain;
  onDomainChange: (domain: ProjectDomain) => void;
  contextNote: string;
  onContextNoteChange: (value: string) => void;
  requestText: string;
  onRequestTextChange: (value: string) => void;
  onClearEditor: () => void;
  onSelectExample: (preset: SampleRequestPreset) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  error: AnalysisErrorState | null;
}

export function RequestInputPanel({
  projectLabel,
  onProjectLabelChange,
  domain,
  onDomainChange,
  contextNote,
  onContextNoteChange,
  requestText,
  onRequestTextChange,
  onClearEditor,
  onSelectExample,
  onAnalyze,
  isAnalyzing,
  error,
}: RequestInputPanelProps) {
  const [examplesOpen, setExamplesOpen] = useState(false);

  const handleLoadExample = (preset: SampleRequestPreset) => {
    onSelectExample(preset);
    setExamplesOpen(false);
  };

  const trimmedLength = requestText.trim().length;
  const wordCount = trimmedLength ? requestText.trim().split(/\s+/).length : 0;
  const canAnalyze = trimmedLength >= 5 && !isAnalyzing;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Document-Analysis Header with Concise Onboarding */}
      <header className="border-b border-[#e5e1d8] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-slate-950">
            New requirement clarification
          </h1>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed max-w-2xl">
            Paste the client&apos;s unmodified email, chat, or brief below — typos, informal phrasing,
            or Hinglish included. BriefReady separates what is clearly agreed from vague wishes and
            missing decisions.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={examplesOpen}
          onClick={() => setExamplesOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded border border-[#d9d4c9] bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-[#f5f2eb] transition-colors cursor-pointer shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5 text-teal-800" />
          <span>Example requests</span>
          {examplesOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          )}
        </button>
      </header>

      {/* Compact 3-Step First-Time Guidance Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-[#e5e1d8] pb-4 text-xs text-slate-600">
        <div>
          <span className="font-semibold text-teal-900">1. Keep original words:</span>{' '}
          Do not fix grammar or guess missing answers before analysing.
        </div>
        <div>
          <span className="font-semibold text-teal-900">2. Pick project domain:</span>{' '}
          Adapts missing-decision checks (pages, payments, platforms, handoff).
        </div>
        <div>
          <span className="font-semibold text-teal-900">3. Review &amp; send:</span>{' '}
          Inspect exact quotes, edit your brief, and copy client messages.
        </div>
      </div>

      {/* Expandable Compact Example Library */}
      {examplesOpen && (
        <section
          aria-label="Example client request library"
          className="border border-[#d9d4c9] bg-white rounded-sm divide-y divide-[#e5e1d8] animate-reveal"
        >
          <div className="px-4 py-2 bg-[#f5f2eb] flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-slate-600">
              Select a sample request (updates project name, domain, and editor text)
            </span>
            <button
              type="button"
              onClick={() => setExamplesOpen(false)}
              className="text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Close
            </button>
          </div>
          {SAMPLE_REQUESTS.map((sample) => {
            const isLoaded = requestText === sample.requestText;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadExample(sample)}
                className={`w-full px-4 py-2.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isLoaded ? 'bg-teal-50/50 border-l-[3px] border-l-teal-700' : 'hover:bg-[#fcfbf8]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-950">{sample.label}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-teal-800 font-medium">{sample.tag}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{sample.summary}</p>
                </div>
                <span className="shrink-0 text-[11px] font-mono-code text-slate-500">
                  {DOMAIN_LABELS[sample.domain]}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {/* A. Project Identity */}
      <section aria-label="Project identity" className="space-y-4 pb-2 border-b border-[#e5e1d8]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-6">
            <label
              htmlFor="project-label-input"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Project name <span className="font-normal lowercase text-slate-400">(optional)</span>
            </label>
            <input
              id="project-label-input"
              type="text"
              maxLength={120}
              value={projectLabel}
              onChange={(e) => onProjectLabelChange(e.target.value)}
              placeholder="e.g., Artisan Bakery Website"
              className="w-full border-b border-slate-300 bg-transparent px-0 py-1.5 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="md:col-span-6">
            <label
              htmlFor="project-context-input"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Source channel{' '}
              <span className="font-normal lowercase text-slate-400">(optional)</span>
            </label>
            <input
              id="project-context-input"
              type="text"
              maxLength={120}
              value={contextNote}
              onChange={(e) => onContextNoteChange(e.target.value)}
              placeholder="e.g., WhatsApp message, initial inquiry email"
              className="w-full border-b border-slate-300 bg-transparent px-0 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="pb-3">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Project domain
          </span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Project domain">
            {PROJECT_DOMAINS.map((d) => {
              const selected = domain === d;
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onDomainChange(d)}
                  className={`rounded-sm border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#0a1628] bg-[#0a1628] text-white'
                      : 'border-[#d9d4c9] bg-white text-slate-700 hover:bg-[#f5f2eb]'
                  }`}
                >
                  {DOMAIN_LABELS[d]}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* B. Original Client Request Editor */}
      <section aria-label="Original client request editor" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="client-request-textarea"
            className="text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Original client request
          </label>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="font-mono-code text-[11px]">
              {wordCount} words · {requestText.length}/20000 chars
            </span>
            {(requestText.length > 0 || projectLabel.length > 0 || contextNote.length > 0) && (
              <button
                type="button"
                onClick={onClearEditor}
                className="text-xs font-medium text-slate-600 hover:text-slate-950 underline underline-offset-2 cursor-pointer"
              >
                Clear editor
              </button>
            )}
          </div>
        </div>

        <textarea
          id="client-request-textarea"
          rows={8}
          value={requestText}
          onChange={(e) => onRequestTextChange(e.target.value)}
          placeholder="Paste the client's raw message, email, or requirements verbatim..."
          className="w-full rounded-sm border border-[#d9d4c9] border-l-[3px] border-l-[#0a1628] bg-white px-5 py-4 text-[15px] leading-[1.75] text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:border-l-teal-700 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-500">
            Preserved verbatim for evidence linking. Omit sensitive passwords or private tokens.
          </p>
          {trimmedLength > 0 && trimmedLength < 5 && (
            <p className="font-medium text-amber-800">Enter at least 5 characters to analyse.</p>
          )}
        </div>
      </section>

      {/* Honest Server Error Alert */}
      {error && (
        <div
          role="alert"
          className="border-l-[3px] border-l-rose-600 border border-rose-200 bg-rose-50/80 px-4 py-3.5 text-xs text-rose-950 space-y-1.5"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
            <span>Analysis unavailable ({error.code})</span>
          </div>
          <p className="leading-relaxed text-rose-900">
            {error.code === 'MISSING_API_KEY'
              ? 'This deployment does not currently have a server-side Gemini API key configured (GEMINI_API_KEY). Ask the site maintainer to set GEMINI_API_KEY in server environment variables and redeploy.'
              : error.message}
          </p>
        </div>
      )}

      {/* C. Prominent Analysis Action */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5e1d8]">
        <div className="text-xs text-slate-600">
          {isAnalyzing ? (
            <span className="text-teal-900 font-medium">
              Scanning phrasing, extracting requirements, and verifying exact quotes...
            </span>
          ) : (
            <span>
              Unsupported claims are flagged for review — never silently converted into confirmed
              scope.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          className="inline-flex items-center gap-2 rounded-sm bg-[#0f766e] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0d655e] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analysing Request...
            </>
          ) : (
            <>
              Analyse Request
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
