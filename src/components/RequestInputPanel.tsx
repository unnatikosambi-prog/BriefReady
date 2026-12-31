'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';
import { SAMPLE_REQUESTS, type SampleRequestPreset } from '@/lib/samples';
import { PROJECT_DOMAINS, type ProjectDomain } from '@/lib/types';

export interface AnalysisErrorState {
  code: string;
  message: string;
  modelAttempted?: string;
}

interface RequestInputPanelProps {
  projectLabel: string;
  onProjectLabelChange: (value: string) => void;
  domain: ProjectDomain;
  onDomainChange: (domain: ProjectDomain) => void;
  requestText: string;
  onRequestTextChange: (value: string) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  error: AnalysisErrorState | null;
}

export function RequestInputPanel({
  projectLabel,
  onProjectLabelChange,
  domain,
  onDomainChange,
  requestText,
  onRequestTextChange,
  onAnalyze,
  isAnalyzing,
  error,
}: RequestInputPanelProps) {
  const applySample = (preset: SampleRequestPreset) => {
    onProjectLabelChange(preset.projectLabel);
    onDomainChange(preset.domain);
    onRequestTextChange(preset.requestText);
  };

  const trimmedLength = requestText.trim().length;
  const wordCount = trimmedLength ? requestText.trim().split(/\s+/).length : 0;
  const canAnalyze = trimmedLength >= 5 && !isAnalyzing;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Workspace Header */}
      <div className="border-b border-[#e5e1d8] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-teal-800 font-medium">
            Step 01 · Request Intake
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-slate-950 mt-1">
            Clarify a client project request
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md">
          Paste the exact email or message received. BriefReady preserves original wording and
          separates verified facts from gaps.
        </p>
      </div>

      {/* Balanced Two-Column Writing & Context Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Request Editor & Context (7 cols) */}
        <section className="lg:col-span-7 rounded-md border border-[#d9d4c9] bg-white overflow-hidden">
          {/* Project Context Header */}
          <div className="border-b border-[#e5e1d8] bg-[#fcfbf8] px-5 py-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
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
                  className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="text-right hidden sm:block">
                <span className="font-mono-code text-[11px] text-slate-500">
                  {wordCount} words · {requestText.length}/20000 chars
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Project domain
              </span>
              <div
                className="flex flex-wrap gap-1.5"
                role="radiogroup"
                aria-label="Project domain"
              >
                {PROJECT_DOMAINS.map((d) => {
                  const selected = domain === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onDomainChange(d)}
                      className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0a1628] bg-[#0a1628] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Request Editor */}
          <div className="p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="client-request-textarea"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Original client request
              </label>
              {requestText.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onProjectLabelChange('');
                    onRequestTextChange('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-950 underline underline-offset-2 cursor-pointer"
                >
                  Clear editor
                </button>
              )}
            </div>

            <textarea
              id="client-request-textarea"
              rows={7}
              value={requestText}
              onChange={(e) => onRequestTextChange(e.target.value)}
              placeholder="Paste the client's informal message, email, or WhatsApp note verbatim..."
              className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-4 py-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-slate-500">
                Original text stays unmodified. Omit confidential keys or personal identifiers.
              </p>
              {trimmedLength > 0 && trimmedLength < 5 && (
                <p className="font-medium text-amber-700">
                  Enter at least 5 characters to analyse.
                </p>
              )}
            </div>
          </div>

          {/* Honest Error Alert */}
          {error && (
            <div
              role="alert"
              className="mx-5 mb-4 rounded border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 space-y-1"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>Analysis failed ({error.code})</span>
              </div>
              <p className="leading-relaxed text-rose-800">{error.message}</p>
              {error.modelAttempted && (
                <p className="font-mono-code text-[11px] text-rose-700">
                  Configured model: {error.modelAttempted}
                </p>
              )}
            </div>
          )}

          {/* Prominent Analysis Action */}
          <div className="border-t border-[#e5e1d8] bg-[#fcfbf8] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              AI candidates are independently verified against verbatim quotes.
            </span>

            <button
              type="button"
              disabled={!canAnalyze}
              onClick={onAnalyze}
              className="inline-flex items-center gap-2 rounded bg-[#0f766e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d655e] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing request...
                </>
              ) : (
                <>
                  Analyse request
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right: Compact Example Request Selector & Verification Guide (5 cols) */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-md border border-[#d9d4c9] bg-[#f5f2eb] overflow-hidden">
            <div className="border-b border-[#e5e1d8] px-4 py-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Example client requests
              </h2>
              <span className="text-[11px] text-slate-500">Click to load</span>
            </div>

            <div className="divide-y divide-[#e5e1d8] bg-white">
              {SAMPLE_REQUESTS.map((sample) => {
                const isLoaded = requestText === sample.requestText;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => applySample(sample)}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      isLoaded ? 'bg-teal-50/50 border-l-[3px] border-l-teal-700' : 'hover:bg-[#fcfbf8]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-900">{sample.label}</span>
                        <span className="text-[11px] text-slate-400">·</span>
                        <span className="text-[11px] font-medium text-teal-800">{sample.tag}</span>
                      </div>
                      <p className="text-[11.5px] leading-snug text-slate-600 mt-0.5 line-clamp-2">
                        {sample.summary}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-slate-500 pt-0.5">
                      {sample.domain}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-md border border-[#e5e1d8] bg-white px-4 py-3.5 space-y-2 text-xs">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              How BriefReady classifies findings
            </h3>
            <ul className="space-y-1.5 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-teal-600 shrink-0" />
                <span>
                  <strong className="text-slate-900">Confirmed:</strong> Explicitly stated and
                  verified verbatim, normalised, typo-tolerantly, or via Hinglish matching.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>
                  <strong className="text-slate-900">Unclear:</strong> Vague, conditional, or
                  deferred phrases flagged for client clarification.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-rose-600 shrink-0" />
                <span>
                  <strong className="text-slate-900">Missing &amp; Exclusions:</strong> Absent
                  domain decisions and explicit &ldquo;skip / do not include&rdquo; clauses.
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
