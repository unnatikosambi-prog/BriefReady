# BriefReady

**Before you build it, understand it.**

BriefReady is an evidence-linked client requirement clarification and project briefing workspace for freelancers, designers, developers, and small digital agencies. Rather than acting as a generic chatbot or turning guesses into client commitments, BriefReady preserves the client's original wording verbatim and separates **Confirmed** requirements, **Unclear** phrasing, **Missing** decisions, **Explicit exclusions**, **Conditional / Future scope**, and **Contradictions / Scope tensions**.

- **Live Deployment Link:** Pending public GitHub push & Vercel deployment (configure required server variables in Vercel below to obtain the live `https://*.vercel.app` link).

---

## Core Workflow & Features

1. **Landing Onboarding & Embedded Walkthrough (`/`)**
   - Plain-language explanation of **Confirmed**, **Unclear**, and **Missing** for freelancers.
   - **Watch Demo** section serving an embedded HTML5 walkthrough video (`public/briefready-demo.webm` & `public/briefready-demo-poster.png`).
   - Interactive bakery scope demonstration showing live highlight-to-finding tracing.
   - Single **Try BriefReady** action entering the workspace at `/app` (`/workspace` redirects to `/app`).

2. **Request Intake & Deterministic Pre-Analysis (`/app`)**
   - Enter an optional project name, optional source channel context, choose a project domain (`Website`, `E-commerce`, `Web Application`, `Mobile Application`, `UI/UX`, `Other`), and paste the raw message verbatim.
   - Preserves typos, slang, and Hinglish without rewriting.
   - Scans locally before AI extraction for vague terms (`modern`, `simple`, `attractive`, `user-friendly`, `fast`, `affordable`, `professional`, `ASAP`, `soon`, `as early as possible`, `scalable`, `secure`, `easy to use` evaluated in context), dates/deadlines, quantities, deliverable cues, negations, conditionals/future markers, and Hinglish expressions.

3. **Structured AI Extraction & Usage Protection (`@google/genai` + `src/lib/server/guard.ts`)**
   - Server-side extraction via `POST /api/analyze` using Google Gemini (`gemini-3.5-flash-lite` by default, configurable via `GEMINI_MODEL`) with `maxOutputTokens` budget (default `3072`), `application/json` `responseSchema`, and strict **Zod** validation (`src/lib/schemas.ts`, 5,000-character max input).
   - Server-only `GEMINI_API_KEY` protection: never exposed to client bundles, responses, or logs.
   - Public abuse & quota protection: hashed-IP per-minute rate limiting (`BRIEFREADY_IP_LIMIT_PER_MIN`), global daily request budget (`BRIEFREADY_DAILY_BUDGET`), concurrent in-flight deduplication, SHA-256 ephemeral caching (`10 min` TTL, storing derived JSON extractions without retaining raw client messages), and **Upstash Redis REST** (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) for distributed rate limits across Vercel serverless instances.

4. **4-Tier Evidence Verification Engine & Classification Guardrails**
   - Checks every AI-proposed `sourceQuote` against the preserved client wording and computes character offsets `[startIndex, endIndex]`:
     - `EXACT`: verbatim substring match.
     - `NORMALISED`: case, whitespace, smart-quote, dash, and punctuation-normalized match.
     - `TYPO_TOLERANT`: token-window alignment using bounded Damerau-Levenshtein distance and bigram safeguards (`similarity >= 0.72`).
     - `HINGLISH_AWARE`: bidirectional Romanized Hindi-English equivalence mapping (`abhi nahi chahiye`, `baad me`, `jaldi`, `sasta`, `banwana`).
     - `NO_RELIABLE_MATCH`: unsupported quotes are blocked from `CONFIRMED` and flagged for human review.
   - Deterministic guardrails catch negation/polarity inversions (`POLARITY_ALERT`), isolate conditional/future phrases (`CONDITIONAL` / `FUTURE`), and preserve **human final review** (`Approve`, `Confirm`, `Unclear`, `Missing`, `Exclusion`).

5. **Three-Pane Evidence Inspection Workspace**
   - **Left pane:** Verbatim client request with interactive color-coded source highlights and match-method offsets.
   - **Centre pane:** Structured requirement ledger displaying issue title, category, evidence quote (or explicit absence note for missing decisions), explanation, why it matters, what needs clarification, suggested client question, and impact-based priority (`HIGH` / `MEDIUM` / `LOW`).
   - **Right pane:** Prioritised clarification questions, unresolved missing decisions, and project context summary.

6. **Contradictions & Scope-Tension Review**
   - Surfaces logical contradictions (e.g., conflicting payment instructions or page counts) quoting both conflicting phrases verbatim without silently resolving either side, clearly distinguished from `SCOPE_TENSION`.

7. **Separated Deliverables Checklist & Domain Coverage**
   - **Deliverables checklist** (`src/components/DomainChecklistPanel.tsx`) strictly isolates:
     1. **Confirmed deliverables** (evidence-verified v1 commitments only, checkable & editable)
     2. **Pending confirmations** (unclear, conditional, future, missing, or contradicted items)
     3. **Optional domain recommendations** (tailored for `Website`, `E-commerce`, `Web Application`, `Mobile Application`, `UI/UX`, `Other` — never automatically treated as agreed deliverables)

8. **14-Section Editable Project Brief**
   - Separates verified client-stated facts from editable user notes and preserves unresolved sections as `"To be confirmed."`, including dedicated sections for **Conditional requirements**, **Future scope**, **Unclear requirements**, **Missing decisions**, and **Pending client confirmations**, with copy, `.md` export, and Print/PDF.

9. **Prioritised Questions & Client Communication Assistant**
   - Dedicated **Client Communication Assistant** (`src/components/ClientCommunicationPanel.tsx`) generating editable, copy-ready **Option 1 — Message** (WhatsApp/chat) and **Option 2 — Email** (subject line, greeting, context respecting exclusions, prioritised questions, closing) from real open gaps without auto-sending.

---

## System Architecture & Key Technical Decisions

See [docs/architecture.md](docs/architecture.md) for the full pipeline diagram.

- **Decoupled AI Extraction vs. Deterministic Verification:** Rather than trusting raw LLM classifications, Gemini returns candidate findings with verbatim quotations, and TypeScript modules (`evidence.ts`, `classification.ts`, `contradictions.ts`, `checklists.ts`, `brief.ts`) verify every quote, block unverified confirmations, enforce polarity checks, and build the brief deterministically.
- **Strict JSON Schema + Zod Validation (`gemini.ts`, `schemas.ts`):** Uses Google Gemini `responseSchema` alongside Zod runtime validation; malformed/empty AI output returns an honest error (`502`) rather than fabricated results.
- **REST-Based Distributed Guard for Serverless (`guard.ts`):** Uses HTTPS `fetch()` calls to Upstash Redis REST `/pipeline` (`INCR` + `EXPIRE`) instead of persistent TCP connections so IP rate limits and the global daily budget work reliably across Vercel serverless invocations.
- **Separation of Client Facts & Freelancer Edits (`brief.ts`, `BriefEditorPanel.tsx`):** Verified quotations render separately from editable notes so manual edits never overwrite what the client actually wrote.

---

## APIs, AI Models, Libraries & AI Assistance Disclosure

- **AI Model & Provider:** Google Gemini API via `@google/genai` SDK (`gemini-3.5-flash-lite` default, configurable via `GEMINI_MODEL`).
- **Rate Limiting / Budget API:** Upstash Redis REST API (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`).
- **Frameworks & Libraries:** Next.js 15 (App Router), React 19, TypeScript 5.8, Tailwind CSS v4, Zod 3.24, `lucide-react`, `@fontsource/newsreader`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono`.
- **Testing Tooling:** Vitest (`tests/*.test.ts`) and Playwright Core (`playwright-core` + headless Edge in `tests/e2e.browser.mjs`).
- **AI Assistance Disclosure:** AI coding assistance was used during engineering, UI iteration, and test scaffolding alongside manual architectural review, deterministic guardrail verification, and end-to-end QA testing. No AI-generated requirement is presented to end users without deterministic source-quote checking and explicit human oversight controls.

---

## Privacy, Security, Accessibility & Human Oversight

- **API Key Isolation:** `GEMINI_API_KEY` and `UPSTASH_REDIS_REST_TOKEN` are accessed strictly server-side (`src/lib/ai/gemini.ts`, `src/lib/server/guard.ts`). No secret keys use `NEXT_PUBLIC_`, and sanitized server logs redact credentials (`AIza...`, `Bearer ...`).
- **Privacy & Minimal Retention:** Client requests are processed transiently without a permanent database; the optional 10-minute duplicate extraction cache indexes requests via SHA-256 hash (`buildExtractionCacheKey`), and client IPs are hashed daily via SHA-256 (`hashClientIp`) before rate limiting.
- **Accessibility:** Semantic landmarks (`nav`, `main`, `aside`, `article`), `<label>` and `aria-label` associations, keyboard-activatable source highlight spans (`tabIndex={0}`, `Enter`/`Space`), text badges accompanying all status colors, and responsive desktop/tablet/mobile layouts without horizontal overflow.
- **Human Oversight:** Every finding surfaces its verification method (`EXACT`, `NORMALISED`, `TYPO_TOLERANT`, `HINGLISH_AWARE`, or `NO_RELIABLE_MATCH`) and requires human confirmation (`Approve`, `Confirm`, `Unclear`, `Missing`, `Exclusion`). Items lacking verifiable quotes disable `Confirm` and `Exclusion`.

---

## Local Setup & Vercel Deployment

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create gitignored `.env.local` from `.env.example` (never commit `.env.local` or put real keys in `.env.example`):
   ```env
   GEMINI_API_KEY=your_google_ai_studio_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_MAX_OUTPUT_TOKENS=3072
   BRIEFREADY_IP_LIMIT_PER_MIN=8
   BRIEFREADY_DAILY_BUDGET=250
   UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
   UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
   ```
3. Run automated verification checks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm run test:e2e
   ```
4. Start locally:
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000** -> click **Try BriefReady** -> `/app`.
5. **Vercel Deployment:**
   - Push to GitHub (`git remote add origin ... && git push -u origin master`), confirm `.env.local` is untracked.
   - Import the repo in Vercel and add `GEMINI_API_KEY`, `GEMINI_MODEL`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` under **Project Settings -> Environment Variables**.
   - Deploy and check `/api/health` confirms `"aiConfigured": true` and `"persistentRateLimitConfigured": true`.

---

## Known Limitations & Realistic Future Roadmap

See [docs/testing-and-limitations.md](docs/testing-and-limitations.md) for testing details.

- **Current Limitations:**
  - **Stateless MVP:** Refreshing or closing the browser clears session analyses and manual edits unless copied or exported (`.md` / Print).
  - **Curated Hinglish Dictionary:** `HINGLISH_AWARE` uses a deterministic bilingual lexicon; uncommon regional idioms outside it fall back cleanly to `NO_RELIABLE_MATCH` for human review.
  - **Quote Presence vs. Semantic Nuance:** Verifying exact phrase positions checks local polarity/conditional cues, but nuanced sarcasm or distant cross-paragraph dependencies still require human judgement.
  - **No Auto-Sending:** Email/WhatsApp drafts are deliberately copy-and-paste to stay within MVP boundaries.
  - **Silent Demo Asset:** `public/briefready-demo.webm` is a silent captioned product walkthrough video without spoken narration.
- **Realistic Future Roadmap:**
  - Optional encrypted/opt-in shareable client clarification links where clients can answer questions directly.
  - Expanded Hinglish and multilingual normalization dictionaries with configurable agency terminology.
  - Agency/team brief templates and PDF styling presets exported directly with client approval timestamps.

---

## Team & Attribution

**Team:** Unnati Kosambi & Chintvi Shah (We Code Coders Hackathon)

- **Unnati Kosambi:** Requirement classification design, Gemini extraction prompt & Zod schemas, vague-term lexicon, 4-tier evidence verification engine, negation/contradiction guardrails, server API protection & Upstash Redis rate limiting, communication draft logic, and automated scenario/API tests.
- **Chintvi Shah:** Editorial UI design, landing page & Watch Demo composition, AppShell navigation rail, `/app` intake workspace, three-pane evidence inspection, deliverables checklist separation, 14-section brief editor, and Client Communication Assistant UI.
- **Shared:** System architecture, `/api/analyze` integration, browser E2E testing, debugging, deployment preparation, and documentation.
