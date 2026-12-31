import React from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { LandingHeroPreview } from '@/components/LandingHeroPreview';
import { LandingInteractiveDemo } from '@/components/LandingInteractiveDemo';

const UNSETTLED_POINTS = [
  {
    term: 'Modern design',
    quote: '"modern bakery website"',
    gap: 'No visual references, moodboard, typography direction, or existing brand guidelines provided.',
  },
  {
    term: 'Exact deadline',
    quote: '"Make it live ASAP"',
    gap: '"ASAP" expresses urgency without a launch date, review cadence, or milestone schedule.',
  },
  {
    term: 'Page structure',
    quote: '"Include the menu and contact form"',
    gap: 'Does not specify total page count, navigation hierarchy, menu categories, or mobile layout scope.',
  },
  {
    term: 'Content responsibility',
    quote: 'Not mentioned in message',
    gap: 'Unclear who supplies bakery photography, pricing copy, domain access, and hosting setup.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f4] text-slate-900">
      {/* Editorial Top Header */}
      <header className="sticky top-0 z-30 bg-[#0a1628]/95 backdrop-blur border-b border-slate-800 text-slate-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded border border-teal-400/30 bg-teal-500/15 text-teal-300">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z" />
                <path d="m9 14 2 2 4-4" />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">BriefReady</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300">
            <a href="#problem" className="hover:text-white transition-colors">
              The problem
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#demo" className="hover:text-white transition-colors">
              Interactive demo
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors"
            >
              Try it now
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION — Full-Width Midnight Navy Editorial Composition */}
      <section className="w-full bg-[#0a1628] text-[#faf8f4] border-b border-slate-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                Evidence-linked requirement verification
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.45rem] font-medium leading-[1.08] tracking-tight text-[#faf8f4]">
                Before you build it, understand it.
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed text-slate-300 max-w-xl">
                Client requests are not always clear. BriefReady turns informal project messages into
                evidence-linked requirements, actionable questions and structured project briefs.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#demo"
                  className="inline-flex items-center gap-2 rounded bg-[#0f766e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors"
                >
                  Explore BriefReady
                  <ArrowDown className="h-4 w-4" />
                </a>

                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 rounded border border-slate-600 bg-transparent px-5 py-3 text-sm font-semibold text-[#faf8f4] hover:border-teal-400 hover:text-teal-200 transition-colors"
                >
                  Try it now
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="pt-4 border-t border-slate-800/90 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                <span>Source-quote verification</span>
                <span>·</span>
                <span>Negation &amp; contradiction review</span>
                <span>·</span>
                <span>No silent assumptions</span>
              </div>
            </div>

            {/* Right Integrated Product Specimen */}
            <div className="lg:col-span-6">
              <LandingHeroPreview />
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM SECTION */}
      <section id="problem" className="w-full py-16 sm:py-24 border-b border-[#e5e1d8]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-12">
          <div className="max-w-3xl space-y-3">
            <span className="text-[11px] font-mono-code uppercase tracking-[0.14em] text-rose-700 font-medium">
              The ambiguity trap
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-950 leading-[1.15]">
              One vague message can lead to an entire project going wrong.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: The Raw Message */}
            <div className="lg:col-span-5 rounded-md border border-[#d9d4c9] bg-white p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500">
                <span className="font-semibold">Typical client message</span>
                <span className="font-mono-code">14 words</span>
              </div>

              <blockquote className="font-display text-2xl sm:text-[26px] leading-snug text-slate-950 border-l-[3px] border-amber-500 pl-5 py-1">
                &ldquo;Need a <span className="bg-amber-100 px-1">modern</span> bakery website.
                Include the menu and contact form. Make it live{' '}
                <span className="bg-amber-100 px-1">ASAP</span>.&rdquo;
              </blockquote>

              <p className="text-xs leading-relaxed text-slate-600 pt-2">
                A message like this expresses an intention without defining executable project scope.
                When freelancers guess the missing pieces, expectations diverge before design or code
                even starts.
              </p>
            </div>

            {/* Right: Editorial Breakdown of Unsettled Decisions */}
            <div className="lg:col-span-7 border-t border-[#d9d4c9] divide-y divide-[#e5e1d8]">
              {UNSETTLED_POINTS.map((item) => (
                <div
                  key={item.term}
                  className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline"
                >
                  <div className="sm:col-span-4">
                    <h3 className="text-sm font-semibold text-slate-950">{item.term}</h3>
                    <span className="font-mono-code text-[11px] text-amber-800">{item.quote}</span>
                  </div>
                  <p className="sm:col-span-8 text-sm leading-relaxed text-slate-600">{item.gap}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="w-full bg-white py-16 sm:py-24 border-b border-[#e5e1d8]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <span className="text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-800 font-medium">
              How BriefReady works
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-950 leading-[1.15]">
              Structured clarity without losing the client&apos;s exact words.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 border border-[#e5e1d8] rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[#e5e1d8] bg-[#faf8f4]">
            {/* Step 01 */}
            <div className="p-7 space-y-6 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="font-mono-code text-xs font-semibold tracking-wider text-teal-800">
                  01 — PASTE
                </div>
                <h3 className="text-lg font-semibold text-slate-950">
                  Paste the client&apos;s original message.
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Drop in an email, WhatsApp thread, or chat note alongside the project domain. The
                  source text stays untouched verbatim.
                </p>
              </div>

              {/* Miniature Visual: Raw Input Sheet */}
              <div className="rounded border border-[#e5e1d8] bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono-code text-slate-400">
                  <span>DOMAIN: WEBSITE</span>
                  <span>PRESERVED</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="h-2 w-11/12 rounded-sm bg-slate-200" />
                  <div className="h-2 w-9/12 rounded-sm bg-slate-200" />
                  <div className="h-2 w-7/12 rounded-sm bg-amber-200" />
                </div>
              </div>
            </div>

            {/* Step 02 */}
            <div className="p-7 space-y-6 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="font-mono-code text-xs font-semibold tracking-wider text-teal-800">
                  02 — REVIEW
                </div>
                <h3 className="text-lg font-semibold text-slate-950">
                  Understand what is confirmed, unclear and missing.
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Every requirement is checked against the original text via exact, normalised,
                  typo-tolerant, and Hinglish-aware verification.
                </p>
              </div>

              {/* Miniature Visual: Evidence Trace */}
              <div className="rounded border border-[#e5e1d8] bg-white p-3.5 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                    CONFIRMED
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-500">Exact match</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    UNCLEAR
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-500">Vague wording</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                    MISSING
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-500">Open decision</span>
                </div>
              </div>
            </div>

            {/* Step 03 */}
            <div className="p-7 space-y-6 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="font-mono-code text-xs font-semibold tracking-wider text-teal-800">
                  03 — PREPARE
                </div>
                <h3 className="text-lg font-semibold text-slate-950">
                  Create an editable brief and prioritised questions.
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Export a 10-section brief using only verified facts (&ldquo;To be confirmed&rdquo;
                  for gaps) and copy ranked questions ready to send.
                </p>
              </div>

              {/* Miniature Visual: Brief + Questions */}
              <div className="rounded border border-[#e5e1d8] bg-white p-3.5 space-y-2 text-[11px]">
                <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
                  Project Brief Draft
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Deliverables</span>
                  <span className="text-teal-700 font-medium">Verified</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Deadlines</span>
                  <span className="italic text-slate-400">To be confirmed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PRODUCT DEMONSTRATION */}
      <section id="demo" className="w-full py-16 sm:py-24 border-b border-[#e5e1d8]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-800 font-medium">
              Interactive product demonstration
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-950 leading-[1.15]">
              Inspect how findings link back to exact client wording.
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Select any requirement on the right or click a highlighted phrase on the left to see
              how BriefReady separates confirmed scope, explicit exclusions, unclear wording, and
              missing decisions.
            </p>
          </div>

          <LandingInteractiveDemo />
        </div>
      </section>

      {/* FINAL CTA */}
      <section id="start" className="w-full bg-[#0a1628] text-[#faf8f4]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#faf8f4]">
            Clarity before commitment.
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300 max-w-xl mx-auto">
            Paste your real client message, inspect the evidence behind every requirement, and send
            prioritised clarification questions before quoting or writing code.
          </p>
          <div className="pt-2">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2.5 rounded bg-[#0f766e] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors"
            >
              Start with your client request.
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal Editorial Footer */}
      <footer className="bg-[#07101f] border-t border-slate-800/80 text-slate-400 text-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <span className="font-semibold text-slate-200">BriefReady</span>
            <span className="mx-2 text-slate-600">·</span>
            <span>Built by Unnati Kosambi &amp; Chintvi Shah</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#demo" className="hover:text-slate-200 transition-colors">
              Interactive demo
            </a>
            <Link href="/workspace" className="text-teal-300 hover:text-teal-200 transition-colors">
              Open workspace →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
