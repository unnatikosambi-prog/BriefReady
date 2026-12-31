# BriefReady

**Before you build it, understand it.**

BriefReady is an evidence-linked client requirement clarification and project briefing workspace for freelancers, designers, developers, and small digital agencies. Rather than acting as a generic chatbot or turning guesses into client commitments, BriefReady preserves the client's original wording verbatim and separates **Confirmed** requirements, **Unclear** phrasing, **Missing** decisions, **Explicit exclusions**, **Conditional / Future scope**, and **Contradictions / Scope tensions**.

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
   - Public abuse & quota protection: hashed-IP per-minute rate limiting (`BRIEFREADY_IP_LIMIT_PER_MIN`), global daily request budget (`BRIEFREADY_DAILY_BUDGET`), concurrent in-flight deduplication, SHA-256 ephemeral caching (`10 min` TTL, storing derived JSON extractions without retaining raw client messages), and optional **Upstash Redis REST** (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) for distributed rate limits across Vercel serverless instances.
   - Zero developer API setup UI is exposed to freelancer end users.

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

## Technology Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + `@fontsource/newsreader`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono`
- **Validation:** Zod (`src/lib/schemas.ts`)
- **AI Extraction:** Google Gemini API (`@google/genai`, default model `gemini-3.5-flash-lite`)
- **Icons:** `lucide-react`
- **Testing:** Vitest (`tests/*.test.ts`) + Playwright headless Edge E2E (`tests/e2e.browser.mjs`)
- **Deployment Target:** Vercel (serverless Next.js App Router + `public/` static assets)

---

## Local Setup & Deployment (Maintainers)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure server-side environment variables in gitignored `.env.local` (never commit keys or put real keys in `.env.example`):
   ```env
   GEMINI_API_KEY=your_google_ai_studio_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Verify types, automated unit/scenario tests, production build, and browser E2E:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm run test:e2e
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000** (landing page) and click **Try BriefReady** to enter `/app`.

5. **Vercel Deployment:** Connect repository in Vercel, add server environment variables `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` in Project Settings -> Environment Variables, and deploy. Note `maxDuration = 60` is configured on `/api/analyze`.

---

## Team & Attribution

**Team:** Unnati Kosambi & Chintvi Shah (We Code Coders Hackathon)

- **Unnati Kosambi:** Requirement classification design, Gemini extraction prompt & Zod schemas, vague-term lexicon, 4-tier evidence verification engine, negation/contradiction guardrails, communication draft logic, and automated scenario test suite.
- **Chintvi Shah:** Editorial UI design, landing page & Watch Demo composition, AppShell navigation rail, `/app` intake workspace, three-pane evidence inspection, deliverables checklist separation, project brief editor, and Client Communication Assistant UI.
- **Shared:** System architecture, `/api/analyze` integration, browser E2E testing, debugging, deployment preparation, and documentation.
