'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Eraser,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { runPreAnalysis } from '@/lib/preanalysis/engine';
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
  // Real-time deterministic pre-scan runs locally with zero API calls
  const livePreAnalysis = useMemo(() => runPreAnalysis(requestText), [requestText]);

  const applySample = (preset: SampleRequestPreset) => {
    onProjectLabelChange(preset.projectLabel);
    onDomainChange(preset.domain);
    onRequestTextChange(preset.requestText);
  };

  const canAnalyze = requestText.trim().length >= 5 && !isAnalyzing;

  return (
    <div className="space-y-6">
      {/* Sample Requests Strip */}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Sample Client Requests (Quick Test Presets)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Load a realistic scenario to test vague terms, exclusions, contradictions, or Hinglish matching.
            </p>
          </div>
          {requestText && (
            <button
              type="button"
              onClick={() => {
                onProjectLabelChange('');
                onRequestTextChange('');
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear Input
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => applySample(sample)}
              className={`rounded-md border p-2.5 text-left transition-colors cursor-pointer ${
                requestText === sample.requestText
                  ? 'border-teal-600 bg-teal-50/50'
                  : 'border-slate-200 bg-slate-50/40 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-900 truncate">{sample.label}</span>
                <span className="shrink-0 rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                  {sample.domain}
                </span>
              </div>
              <p className="text-[11px] leading-snug text-slate-600 line-clamp-2">{sample.summary}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Main Split: Intake Form (Left 7 cols) + Live Deterministic Pre-Scan (Right 5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 rounded-lg border border-slate-200 bg-white p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="project-label-input"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Project Label <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="project-label-input"
                type="text"
                maxLength={120}
                value={projectLabel}
                onChange={(e) => onProjectLabelChange(e.target.value)}
                placeholder="e.g., Artisan Bakery Website"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Project Domain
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
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="client-request-textarea"
                className="block text-xs font-semibold text-slate-700"
              >
                Original Client Request (Preserved Verbatim)
              </label>
              <span className="font-mono-code text-[11px] text-slate-500">
                {livePreAnalysis.wordCount} words • {livePreAnalysis.characterCount}/20000 chars
              </span>
            </div>
            <textarea
              id="client-request-textarea"
              rows={9}
              value={requestText}
              onChange={(e) => onRequestTextChange(e.target.value)}
              placeholder="Paste the client's raw email, WhatsApp message, or chat note exactly as received..."
              className="w-full rounded-md border border-slate-300 bg-[#fcfcfd] px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
              <p className="text-[11px] text-slate-500">
                Privacy note: BriefReady does not require login or store requests in a database. Avoid pasting sensitive passwords or private personal identifiers.
              </p>
              {requestText.trim().length > 0 && requestText.trim().length < 5 && (
                <p className="text-[11px] font-medium text-amber-700">
                  Enter at least 5 characters to analyse.
                </p>
              )}
            </div>
          </div>

          {/* Error Banner (honest failure handling, no fabricated fallback) */}
          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-900 space-y-1.5"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>Analysis failed ({error.code})</span>
              </div>
              <p className="text-rose-800 leading-relaxed">{error.message}</p>
              {error.modelAttempted && (
                <p className="font-mono-code text-[11px] text-rose-700">
                  Configured model: {error.modelAttempted}
                </p>
              )}
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0" />
              <span>AI candidates are verified against verbatim text before confirmation.</span>
            </div>

            <button
              type="button"
              disabled={!canAnalyze}
              onClick={onAnalyze}
              className="inline-flex items-center gap-2 rounded-md bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing & Verifying Quotes...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyse Request
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right Column: Live Deterministic Pre-Analysis Inspector */}
        <aside className="xl:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
                Deterministic Pre-Analysis Scan
              </h2>
              <span className="font-mono-code rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                LOCAL RULES
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Runs instantaneously before AI extraction to anchor vague terms, negations, dates, quantities, and Hinglish signals.
            </p>
          </div>

          {requestText.trim().length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
              Start typing or choose a sample request to inspect deterministic lexical signals.
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500 uppercase">Vague Terms</div>
                  <div className="font-mono-code text-base font-semibold text-amber-700">
                    {livePreAnalysis.summary.unclarifiedVagueCount}
                    {livePreAnalysis.summary.contextualizedVagueCount > 0 && (
                      <span className="text-[10px] font-normal text-slate-500 ml-1">
                        (+{livePreAnalysis.summary.contextualizedVagueCount} qualified)
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500 uppercase">Negations</div>
                  <div className="font-mono-code text-base font-semibold text-rose-700">
                    {livePreAnalysis.summary.negationCount}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500 uppercase">Future / Cond.</div>
                  <div className="font-mono-code text-base font-semibold text-slate-800">
                    {livePreAnalysis.summary.conditionalOrFutureCount}
                  </div>
                </div>
              </div>

              {/* Vague Terms */}
              <div>
                <h3 className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
                  Vague Expressions Detected
                </h3>
                {livePreAnalysis.vagueTerms.length === 0 ? (
                  <p className="text-xs text-slate-400">None detected by lexicon.</p>
                ) : (
                  <div className="space-y-1.5">
                    {livePreAnalysis.vagueTerms.map((vt) => (
                      <div
                        key={vt.id}
                        className={`rounded border px-2.5 py-1.5 text-xs ${
                          vt.contextualized
                            ? 'border-teal-200 bg-teal-50/50 text-teal-900'
                            : 'border-amber-200 bg-amber-50/60 text-amber-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code font-semibold">&ldquo;{vt.matchedText}&rdquo;</span>
                          <span className="text-[10px] font-medium uppercase">
                            {vt.contextualized ? 'Context Qualified' : vt.categoryHint}
                          </span>
                        </div>
                        <p className="text-[11px] opacity-85 mt-0.5">{vt.contextNote}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Negations & Conditionals */}
              {(livePreAnalysis.negations.length > 0 ||
                livePreAnalysis.conditionals.length > 0) && (
                <div>
                  <h3 className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
                    Negations &amp; Conditional Scope Guards
                  </h3>
                  <div className="space-y-1.5">
                    {livePreAnalysis.negations.map((neg) => (
                      <div
                        key={neg.id}
                        className="rounded border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs text-rose-900"
                      >
                        <span className="font-semibold uppercase text-[10px] mr-1.5">
                          [Negation: {neg.cue}]
                        </span>
                        <span className="font-mono-code text-[11px]">{neg.scopeSnippet}</span>
                      </div>
                    ))}
                    {livePreAnalysis.conditionals.map((cond) => (
                      <div
                        key={cond.id}
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800"
                      >
                        <span className="font-semibold uppercase text-[10px] mr-1.5 text-amber-700">
                          [{cond.kind}: {cond.cue}]
                        </span>
                        <span className="font-mono-code text-[11px]">{cond.scopeSnippet}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dates, Quantities & Hinglish */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <h3 className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1">
                    Dates &amp; Quantities
                  </h3>
                  {livePreAnalysis.datesAndDeadlines.length === 0 &&
                  livePreAnalysis.numbersAndQuantities.length === 0 ? (
                    <p className="text-xs text-slate-400">No dates or quantities found.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {livePreAnalysis.datesAndDeadlines.map((d) => (
                        <span
                          key={d.id}
                          className="font-mono-code rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700"
                        >
                          {d.matchedText}
                        </span>
                      ))}
                      {livePreAnalysis.numbersAndQuantities.map((n) => (
                        <span
                          key={n.id}
                          className="font-mono-code rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700"
                        >
                          {n.matchedText}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1">
                    Hinglish Signals
                  </h3>
                  {livePreAnalysis.hinglishExpressions.length === 0 ? (
                    <p className="text-xs text-slate-400">None detected.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {livePreAnalysis.hinglishExpressions.map((h) => (
                        <span
                          key={h.id}
                          className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] text-sky-900"
                          title={h.englishEquivalent}
                        >
                          {h.matchedText} → {h.englishEquivalent}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
