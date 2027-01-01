import React from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, PlayCircle } from 'lucide-react';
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

const THREE_STATES_GUIDE = [
  {
    state: 'Confirmed',
    badgeCls: 'text-teal-900 bg-teal-50 border-teal-200',
    dotCls: 'bg-teal-600',
    plainMeaning: 'Clearly asked for by the client, using their exact words.',
    example: '"Include our menu, contact details and a contact form."',
    whyHelpful:
      'Goes safely into your Confirmed Deliverables checklist and project brief without guesswork.',
  },
  {
    state: 'Unclear',
    badgeCls: 'text-amber-900 bg-amber-50 border-amber-200',
    dotCls: 'bg-amber-500',
    plainMeaning:
      'Mentioned by the client, but too subjective, conditional, or urgent to build accurately yet.',
    example: '"modern bakery website", "attractive", "ASAP"',
    whyHelpful:
      'Flags the exact phrase so you know which specific design or deadline questions to ask.',
  },
  {
    state: 'Missing',
    badgeCls: 'text-rose-900 bg-rose-50 border-rose-200',
    dotCls: 'bg-rose-600',
    plainMeaning:
      'Important project decisions the client forgot to mention at all — never assumed as agreed.',
    example: 'Page count, who provides bakery photos, hosting & domain ownership.',
    whyHelpful:
      'Turns blind spots into concrete clarification questions before you quote or commit to a date.',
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

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300"
          >
            <a href="#problem" className="hover:text-white transition-colors">
              Why BriefReady
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#watch-demo" className="hover:text-white transition-colors">
              Watch demo
            </a>
            <a href="#demo" className="hover:text-white transition-colors">
              Interactive example
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors"
            >
              Try BriefReady
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="w-full bg-[#0a1628] text-[#faf8f4] border-b border-slate-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                Client Requirement Clarification Workspace
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.45rem] font-medium leading-[1.08] tracking-tight text-[#faf8f4]">
                Before you build it, understand it.
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed text-slate-300 max-w-xl">
                Client requests rarely arrive complete. BriefReady turns messy emails, WhatsApp
                notes, and voice transcripts into verified requirements, clear clarification
                questions, an editable project brief, and ready-to-send client messages.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 rounded bg-[#0f766e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors"
                >
                  Try BriefReady
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#watch-demo"
                  className="inline-flex items-center gap-2 rounded border border-slate-600 bg-transparent px-5 py-3 text-sm font-semibold text-[#faf8f4] hover:border-teal-400 hover:text-teal-200 transition-colors"
                >
                  <PlayCircle className="h-4 w-4" />
                  Watch demo
                </a>

                <a
                  href="#demo"
                  className="inline-flex items-center gap-1.5 px-2 py-3 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Explore interactive example
                  <ArrowDown className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="pt-4 border-t border-slate-800/90 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                <span>Source-quote verification</span>
                <span>·</span>
                <span>Contradiction &amp; exclusion checks</span>
                <span>·</span>
                <span>Never turns guesses into scope</span>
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
              Why freelancers need BriefReady
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-950 leading-[1.15]">
              One vague message can lead to an entire project going wrong.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Clients usually know what outcome they want, not how to specify scope. If you start
              designing or coding before catching ambiguity, contradictions, or unmentioned details,
              you end up doing unpaid revisions or missing launch deadlines.
            </p>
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
                Without a structured verification step, it is easy to overlook what is missing and
                accidentally agree to unstated work.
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

      {/* PLAIN-LANGUAGE BEGINNER EXPLANATION OF THE 3 STATES & OUTPUTS */}
      <section id="what-you-get" className="w-full bg-[#f5f2eb] py-16 sm:py-20 border-b border-[#e5e1d8]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-800 font-medium">
              Built for every freelancer — zero jargon
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-950 leading-[1.15]">
              Clear answers sorted into Confirmed, Unclear, and Missing.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Instead of dumping a generic summary, BriefReady checks every point against what the
              client actually wrote and gives you four concrete deliverables before kickoff:
              evidence-linked findings, an editable project brief, a separated deliverables
              checklist, and ready-to-send client messages/emails.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {THREE_STATES_GUIDE.map((item) => (
              <div
                key={item.state}
                className="border border-[#d9d4c9] bg-white p-6 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${item.badgeCls}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${item.dotCls}`} />
                    {item.state}
                  </span>
                  <p className="text-sm font-medium text-slate-950 leading-relaxed">
                    {item.plainMeaning}
                  </p>
                  <p className="font-mono-code text-xs text-slate-600 bg-[#fcfbf8] border border-slate-200 px-3 py-2">
                    {item.example}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 pt-2 border-t border-slate-100">
                  {item.whyHelpful}
                </p>
              </div>
            ))}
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
              Three steps from raw message to confident kickoff.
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
                  Drop in an email, WhatsApp thread, or Hinglish note and choose the project
                  domain (Website, E-commerce, Mobile app, UI/UX, or Web app).
                </p>
              </div>

              <div className="rounded border border-[#e5e1d8] bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono-code text-slate-400">
                  <span>DOMAIN: E-COMMERCE / WEBSITE</span>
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
                  Inspect confirmed, unclear, missing &amp; conflicts.
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Every finding links back to its exact client phrase (including typo and
                  Hinglish matches). Exclusions, future ideas, and contradictions are separated.
                </p>
              </div>

              <div className="rounded border border-[#e5e1d8] bg-white p-3.5 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                    CONFIRMED
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-500">Exact quote</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    UNCLEAR / FUTURE
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-500">Needs clarity</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                    MISSING / CONFLICT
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
                  Export brief, check deliverables &amp; message client.
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Edit your structured project brief (&ldquo;To be confirmed&rdquo; for gaps), track
                  confirmed vs. pending deliverables, and copy a ready-to-send WhatsApp message or
                  email.
                </p>
              </div>

              <div className="rounded border border-[#e5e1d8] bg-white p-3.5 space-y-2 text-[11px]">
                <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
                  Deliverables &amp; Client Assistant
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Confirmed scope</span>
                  <span className="text-teal-700 font-medium">Verified</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Message / Email draft</span>
                  <span className="text-teal-700 font-medium">Ready to copy</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WATCH DEMO SECTION (Embedded Explainer Video from public/ assets) */}
      <section id="watch-demo" className="w-full py-16 sm:py-24 bg-[#0b1628] text-[#faf8f4] border-b border-slate-800">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-300 font-medium">
                Watch Demo
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#faf8f4]">
                See the full workflow inside BriefReady.
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Watch how a raw bakery client inquiry moves from paste to evidence-linked audit,
                deliverables checklist, project brief, and ready-to-send client message.
              </p>
            </div>

            <Link
              href="/app"
              className="inline-flex items-center gap-2 self-start md:self-auto rounded bg-[#0f766e] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors shrink-0"
            >
              Try BriefReady yourself
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-md border border-slate-700 bg-[#07101f] overflow-hidden shadow-sm">
            <video
              controls
              playsInline
              preload="metadata"
              poster="/briefready-demo-poster.png"
              className="w-full aspect-video bg-[#07101f]"
              aria-label="BriefReady product walkthrough video"
            >
              <source src="/briefready-demo.webm" type="video/webm" />
              Your browser does not support embedded HTML5 video. You can open BriefReady directly
              to explore the live workspace.
            </video>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PRODUCT DEMONSTRATION */}
      <section id="demo" className="w-full py-16 sm:py-24 border-b border-[#e5e1d8]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="text-[11px] font-mono-code uppercase tracking-[0.14em] text-teal-800 font-medium">
              Interactive product example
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
            Paste your real client message, inspect the evidence behind every requirement, edit
            your project brief, and send clear follow-up messages before writing code.
          </p>
          <div className="pt-2">
            <Link
              href="/app"
              className="inline-flex items-center gap-2.5 rounded bg-[#0f766e] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#14b8a6] hover:text-slate-950 transition-colors"
            >
              Try BriefReady
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal Editorial Footer */}
      <footer className="bg-[#07101f] border-t border-slate-800/80 text-slate-400 text-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            <span className="font-semibold text-slate-200">BriefReady</span>
            <span className="mx-2 text-slate-600">·</span>
            <span>Built by Unnati Kosambi &amp; Chintvi Shah</span>
            <span className="block sm:inline text-[11px] text-slate-500 sm:ml-2">
              · AI-assisted analysis verified deterministically · Human review required · Stateless session
            </span>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <a href="#watch-demo" className="hover:text-slate-200 transition-colors">
              Watch demo
            </a>
            <a href="#demo" className="hover:text-slate-200 transition-colors">
              Interactive example
            </a>
            <Link href="/app" className="text-teal-300 hover:text-teal-200 transition-colors">
              Try BriefReady →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
