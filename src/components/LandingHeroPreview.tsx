'use client';

import React, { useState } from 'react';

interface HeroItem {
  id: string;
  state: 'CONFIRMED' | 'UNCLEAR' | 'EXCLUSION' | 'MISSING';
  label: string;
  phraseKey: string | null;
  detail: string;
  method: string;
}

const HERO_ITEMS: HeroItem[] = [
  {
    id: 'h-menu',
    state: 'CONFIRMED',
    label: 'Menu showcase & contact form',
    phraseKey: 'menu',
    detail: 'Explicitly stated deliverables verified verbatim.',
    method: 'Exact evidence match',
  },
  {
    id: 'h-excl',
    state: 'EXCLUSION',
    label: 'Online payments excluded for now',
    phraseKey: 'payments',
    detail: 'Detected negation — kept out of required functionality.',
    method: 'Negation guard · Exact match',
  },
  {
    id: 'h-modern',
    state: 'UNCLEAR',
    label: 'Visual style ("modern") & "ASAP"',
    phraseKey: 'modern',
    detail: 'Ambiguous design/urgency words lack references or date.',
    method: 'Vague-term flag · Needs clarification',
  },
  {
    id: 'h-missing',
    state: 'MISSING',
    label: 'Pages, hosting & copy ownership',
    phraseKey: null,
    detail: 'Important decisions absent from the client message.',
    method: 'Absent from original text',
  },
];

export function LandingHeroPreview() {
  const [activeId, setActiveId] = useState<string>('h-menu');
  const activeItem = HERO_ITEMS.find((i) => i.id === activeId) ?? HERO_ITEMS[0];

  const highlightSpan = (key: string, text: string, tone: 'teal' | 'amber' | 'coral') => {
    const isSelected = activeItem.phraseKey === key;
    const toneMap = {
      teal: isSelected
        ? 'bg-teal-500/30 text-teal-100 ring-1 ring-teal-400 underline decoration-teal-300 decoration-2 underline-offset-4'
        : 'text-teal-200 underline decoration-teal-500/70 decoration-2 underline-offset-4 hover:bg-teal-500/15',
      amber: isSelected
        ? 'bg-amber-500/30 text-amber-100 ring-1 ring-amber-400 underline decoration-amber-300 decoration-2 underline-offset-4'
        : 'text-amber-200 underline decoration-amber-500/70 decoration-2 underline-offset-4 hover:bg-amber-500/15',
      coral: isSelected
        ? 'bg-rose-500/30 text-rose-100 ring-1 ring-rose-400 underline decoration-rose-300 decoration-dashed underline-offset-4'
        : 'text-rose-200 underline decoration-rose-400/70 decoration-dashed underline-offset-4 hover:bg-rose-500/15',
    };

    const targetItem = HERO_ITEMS.find((i) => i.phraseKey === key);
    return (
      <button
        type="button"
        onClick={() => targetItem && setActiveId(targetItem.id)}
        className={`inline text-left rounded-[2px] px-0.5 transition-colors cursor-pointer ${toneMap[tone]}`}
      >
        {text}
      </button>
    );
  };

  return (
    <div className="rounded-md border border-slate-700/90 bg-[#0f1f38] shadow-2xl overflow-hidden">
      {/* Specimen Window Bar */}
      <div className="flex items-center justify-between border-b border-slate-700/80 bg-[#0b172b] px-4 py-2.5 text-[11px]">
        <span className="font-mono-code text-slate-300">SPECIMEN · EVIDENCE LINKING</span>
        <span className="text-teal-300 font-medium">Interactive preview</span>
      </div>

      {/* Top: Verbatim Message */}
      <div className="border-b border-slate-700/80 bg-[#122442] px-5 py-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Original client message (click highlighted phrase)
        </div>
        <p className="font-mono-code text-[13px] leading-7 text-slate-100">
          &ldquo;Need a {highlightSpan('modern', 'modern', 'amber')} bakery website. Include the{' '}
          {highlightSpan('menu', 'menu and contact form', 'teal')};{' '}
          {highlightSpan('payments', 'skip online payments for now', 'coral')}. Make it live{' '}
          {highlightSpan('modern', 'ASAP', 'amber')}.&rdquo;
        </p>
      </div>

      {/* Bottom: Connected Findings */}
      <div className="divide-y divide-slate-800/90">
        {HERO_ITEMS.map((item) => {
          const isSelected = item.id === activeId;
          const badgeStyles: Record<HeroItem['state'], { dot: string; label: string; text: string }> = {
            CONFIRMED: { dot: 'bg-teal-400', label: 'CONFIRMED', text: 'text-teal-300' },
            EXCLUSION: { dot: 'bg-rose-400', label: 'EXCLUSION', text: 'text-rose-300' },
            UNCLEAR: { dot: 'bg-amber-400', label: 'UNCLEAR', text: 'text-amber-300' },
            MISSING: { dot: 'bg-rose-500', label: 'MISSING', text: 'text-rose-300' },
          };
          const b = badgeStyles[item.state];

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`w-full px-5 py-3 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                isSelected ? 'bg-[#172c4e]' : 'hover:bg-[#132542]'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${b.dot}`} />
                  <span className={`text-[10px] font-semibold tracking-wider uppercase ${b.text}`}>
                    {b.label}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-xs font-semibold text-white truncate">{item.label}</span>
                </div>
                <p className="text-[11px] text-slate-300 pl-3.5">{item.detail}</p>
              </div>
              <span className="shrink-0 font-mono-code text-[10px] text-slate-400 pt-0.5 hidden sm:inline">
                {item.method}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
