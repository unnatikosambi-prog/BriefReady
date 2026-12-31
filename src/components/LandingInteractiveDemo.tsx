'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface DemoFinding {
  id: string;
  classification: 'CONFIRMED' | 'UNCLEAR' | 'MISSING' | 'EXCLUSION';
  category: string;
  title: string;
  explanation: string;
  quoteId: string | null;
  quoteText: string | null;
  evidenceMethod: string;
  clarification: string | null;
}

const DEMO_FINDINGS: DemoFinding[] = [
  {
    id: 'demo-menu',
    classification: 'CONFIRMED',
    category: 'Functionality',
    title: 'Menu showcase and contact form',
    explanation:
      'Both features are explicitly requested with clear, actionable intent for a bakery website.',
    quoteId: 'q-menu',
    quoteText: 'Include the menu and contact form',
    evidenceMethod: 'Exact evidence match',
    clarification: null,
  },
  {
    id: 'demo-payments',
    classification: 'EXCLUSION',
    category: 'Functionality',
    title: 'Online payments excluded from initial scope',
    explanation:
      'The message explicitly defers online payments. Never misclassify this as a required checkout integration.',
    quoteId: 'q-payments',
    quoteText: 'skip online payments for now',
    evidenceMethod: 'Exact evidence match · Negation guard',
    clarification: null,
  },
  {
    id: 'demo-modern',
    classification: 'UNCLEAR',
    category: 'Design',
    title: 'Subjective visual style ("modern")',
    explanation:
      '"modern" gives no visual direction, reference links, typography, or brand palette.',
    quoteId: 'q-modern',
    quoteText: 'modern bakery website',
    evidenceMethod: 'Exact evidence match · Vague-term flag',
    clarification: 'Ask for 2–3 reference sites, logo files, and brand colors.',
  },
  {
    id: 'demo-asap',
    classification: 'UNCLEAR',
    category: 'Deadline',
    title: 'Unbounded urgency ("ASAP")',
    explanation:
      'Urgency is expressed without a concrete launch date, review window, or delivery milestone.',
    quoteId: 'q-asap',
    quoteText: 'Make it live ASAP',
    evidenceMethod: 'Exact evidence match · Vague-term flag',
    clarification: 'Ask for a target calendar launch date and any hard event deadline.',
  },
  {
    id: 'demo-missing',
    classification: 'MISSING',
    category: 'Deliverables & Content',
    title: 'Page structure, photos, copy & hosting ownership',
    explanation:
      'The request omits total page count, who provides bakery photos/copy, and who owns domain/hosting.',
    quoteId: null,
    quoteText: null,
    evidenceMethod: 'Absent from original request',
    clarification: 'Confirm exact page list, content handover date, and hosting ownership.',
  },
];

export function LandingInteractiveDemo() {
  const [selectedId, setSelectedId] = useState<string>('demo-menu');
  const activeFinding = DEMO_FINDINGS.find((f) => f.id === selectedId) ?? DEMO_FINDINGS[0];

  const renderPhrase = (
    quoteId: string,
    text: string,
    style: 'teal' | 'amber' | 'exclusion'
  ) => {
    const isActive = activeFinding.quoteId === quoteId;
    const toneClasses = {
      teal: isActive
        ? 'bg-teal-100 text-teal-950 ring-2 ring-[#0b1628] underline decoration-teal-700 decoration-2 underline-offset-4'
        : 'bg-teal-50 text-teal-950 underline decoration-teal-600 decoration-2 underline-offset-4 hover:bg-teal-100/70',
      amber: isActive
        ? 'bg-amber-200/80 text-amber-950 ring-2 ring-[#0b1628] underline decoration-amber-700 decoration-2 underline-offset-4'
        : 'bg-amber-100/80 text-amber-950 underline decoration-amber-600 decoration-2 underline-offset-4 hover:bg-amber-200/60',
      exclusion: isActive
        ? 'bg-rose-100 text-slate-950 ring-2 ring-[#0b1628] underline decoration-rose-700 decoration-dashed underline-offset-4'
        : 'bg-slate-200/70 text-slate-900 underline decoration-rose-600 decoration-dashed underline-offset-4 hover:bg-rose-50',
    };

    const linkedFinding = DEMO_FINDINGS.find((f) => f.quoteId === quoteId);
    return (
      <button
        type="button"
        onClick={() => linkedFinding && setSelectedId(linkedFinding.id)}
        className={`inline text-left rounded-[2px] px-1 transition-all cursor-pointer ${toneClasses[style]}`}
      >
        {text}
      </button>
    );
  };

  return (
    <div className="rounded-md border border-[#d9d4c9] bg-white overflow-hidden">
      {/* Explicit Sample Disclosure Banner */}
      <div className="border-b border-[#e5e1d8] bg-[#f5f2eb] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono-code rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
            Interactive Example
          </span>
          <span className="text-slate-700 font-medium">
            Pre-verified sample demonstration — not live AI output
          </span>
        </div>
        <Link
          href="/workspace?sample=vague-bakery"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-950 hover:underline underline-offset-2"
        >
          Run this request in live workspace
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Split Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Verbatim Bakery Request */}
        <div className="lg:col-span-5 bg-[#fcfbf8] border-b lg:border-b-0 lg:border-r border-[#e5e1d8] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500">
              <span className="font-semibold">Original client message</span>
              <span>Click highlighted phrase</span>
            </div>

            <blockquote className="text-lg sm:text-[19px] leading-[1.9] text-slate-900 font-normal">
              &ldquo;Need a {renderPhrase('q-modern', 'modern bakery website', 'amber')}.{' '}
              {renderPhrase('q-menu', 'Include the menu and contact form', 'teal')};{' '}
              {renderPhrase('q-payments', 'skip online payments for now', 'exclusion')}.{' '}
              {renderPhrase('q-asap', 'Make it live ASAP', 'amber')}.&rdquo;
            </blockquote>
          </div>

          <div className="border-t border-[#e5e1d8] pt-4 text-xs text-slate-600 space-y-1.5">
            {activeFinding.quoteText ? (
              <p>
                <span className="font-semibold text-slate-900">Highlighted source phrase: </span>
                <span className="font-mono-code text-slate-800">
                  &ldquo;{activeFinding.quoteText}&rdquo;
                </span>
              </p>
            ) : (
              <p className="text-rose-800 font-medium">
                No source phrase exists in the message — surfaced as a missing decision.
              </p>
            )}
            <p className="text-[11px] text-slate-500">{activeFinding.evidenceMethod}</p>
          </div>
        </div>

        {/* Right: Findings List */}
        <div className="lg:col-span-7 divide-y divide-[#e5e1d8]">
          {DEMO_FINDINGS.map((finding) => {
            const isSelected = finding.id === selectedId;
            const meta: Record<
              DemoFinding['classification'],
              { dot: string; label: string; labelCls: string; border: string }
            > = {
              CONFIRMED: {
                dot: 'bg-teal-600',
                label: 'Confirmed',
                labelCls: 'text-teal-900',
                border: 'border-l-teal-600',
              },
              EXCLUSION: {
                dot: 'bg-rose-600',
                label: 'Explicit Exclusion',
                labelCls: 'text-slate-800',
                border: 'border-l-slate-400',
              },
              UNCLEAR: {
                dot: 'bg-amber-500',
                label: 'Unclear',
                labelCls: 'text-amber-900',
                border: 'border-l-amber-500',
              },
              MISSING: {
                dot: 'bg-rose-600',
                label: 'Missing',
                labelCls: 'text-rose-900',
                border: 'border-l-rose-600',
              },
            };
            const m = meta[finding.classification];

            return (
              <button
                key={finding.id}
                type="button"
                onClick={() => setSelectedId(finding.id)}
                className={`w-full text-left p-5 border-l-[3px] ${m.border} transition-colors cursor-pointer ${
                  isSelected ? 'bg-teal-50/40' : 'bg-white hover:bg-[#fcfbf8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider font-semibold">
                    <span className={`h-2 w-2 rounded-full ${m.dot}`} />
                    <span className={m.labelCls}>{m.label}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500 font-medium normal-case">{finding.category}</span>
                  </div>
                  <span className="text-[11px] text-slate-500">{finding.evidenceMethod}</span>
                </div>

                <h3 className="text-[15px] font-semibold text-slate-950">{finding.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600 mt-0.5">{finding.explanation}</p>

                {finding.clarification && (
                  <p className="text-xs text-slate-800 mt-2">
                    <span className="font-semibold">Suggested clarification: </span>
                    {finding.clarification}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
