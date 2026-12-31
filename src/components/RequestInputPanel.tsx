'use client';

import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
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
  const [samplesOpen, setSamplesOpen] = useState(false);

  const applySample = (preset: SampleRequestPreset) => {
    onProjectLabelChange(preset.projectLabel);
    onDomainChange(preset.domain);
    onRequestTextChange(preset.requestText);
    setSamplesOpen(false);
  };

  const trimmedLength = requestText.trim().length;
  const wordCount = trimmedLength ? requestText.trim().split(/\s+/).length : 0;
  const canAnalyze = trimmedLength >= 5 && !isAnalyzing;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-2 sm:py-6">
      {/* Editorial Introduction */}
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
          Turn client requests into clear project briefs.
        </h1>
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 max-w-2xl">
          Paste an informal client message or email. BriefReady verifies every requirement against
          exact wording, separates confirmed scope from unclear phrasing and missing decisions, and
          prepares client questions before work begins.
        </p>
      </header>

      {/* Primary Document-First Editor Sheet */}
      <section className="rounded-md border border-slate-200 bg-white">
        {/* Compact Metadata Row */}
        <div className="border-b border-slate-200 px-5 py-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-[#fcfbf8]">
          <div className="sm:w-64">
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
              placeholder="e.g., Artisan Bakery Site"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex-1 sm:text-right">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 sm:text-left">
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
                        ? 'border-[#0b1628] bg-[#0b1628] text-white'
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

        {/* Original Request Editor */}
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="client-request-textarea"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Original client request
            </label>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="font-mono-code text-[11px]">
                {wordCount} words · {requestText.length}/20000
              </span>
              {requestText.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onProjectLabelChange('');
                    onRequestTextChange('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="client-request-textarea"
            rows={10}
            value={requestText}
            onChange={(e) => onRequestTextChange(e.target.value)}
            placeholder="Paste the client's raw email, WhatsApp message, or chat note verbatim..."
            className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-4 py-3.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <p className="text-xs text-slate-500">
              Original wording is preserved verbatim. Omit sensitive credentials or confidential data.
            </p>
            {trimmedLength > 0 && trimmedLength < 5 && (
              <p className="text-xs font-medium text-amber-700">
                Enter at least 5 characters to analyse.
              </p>
            )}
          </div>
        </div>

        {/* Error Alert (honest API failure handling; no fake fallback) */}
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

        {/* Prominent Primary Action Footer */}
        <div className="border-t border-slate-200 bg-[#fcfbf8] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Unsupported claims are flagged for human review, never silently confirmed.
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

      {/* Unobtrusive Expandable Sample Requests Disclosure */}
      <section className="border-t border-slate-200 pt-4">
        <button
          type="button"
          aria-expanded={samplesOpen}
          onClick={() => setSamplesOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
        >
          {samplesOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          <span>Try a sample client request</span>
          <span className="text-slate-400 font-normal">
            (vague, contradictory, Hinglish, or clear specs)
          </span>
        </button>

        {samplesOpen && (
          <div className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {SAMPLE_REQUESTS.map((sample) => (
              <div
                key={sample.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 hover:bg-[#fcfbf8]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">{sample.label}</span>
                    <span className="text-[11px] text-slate-500">· {sample.domain}</span>
                    <span className="text-[11px] text-teal-800">· {sample.tag}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{sample.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => applySample(sample)}
                  className="shrink-0 self-start sm:self-center rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-800 hover:border-slate-400 hover:bg-slate-50 cursor-pointer"
                >
                  Load text
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
