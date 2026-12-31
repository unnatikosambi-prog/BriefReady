# BriefReady

**Turn informal client requests into evidence-linked, editable project briefs.**

BriefReady is a lightweight requirement-clarification workspace built for freelancers, freelance designers, developers, and small digital agencies. Rather than acting as a generic chatbot or assuming missing details, BriefReady keeps the client's original wording verbatim and separates **Confirmed** requirements, **Unclear** phrasing, **Missing** decisions, **Explicit exclusions**, and **Contradictions / Scope tensions**.

---

## Core Workflow & Features

1. **Request Intake & Deterministic Pre-Analysis**
   - Paste one informal client request verbatim alongside an optional project label and domain (`Website`, `Web Application`, `Mobile Application`, `UI/UX`, `Other`).
   - Local deterministic pre-analysis scans immediately for vague terms (`modern`, `simple`, `attractive`, `user-friendly`, `fast`, `affordable`, `professional`, `ASAP`, `scalable`, `secure`, `easy to use` — evaluated in surrounding context), dates/deadlines, quantities, deliverable phrases, negations, conditionals/future markers, and Hinglish expressions.

2. **Structured AI Extraction (`@google/genai`)**
   - Server-side extraction via `/api/analyze` using Google Gemini (`gemini-2.5-flash` by default, configurable via `GEMINI_MODEL`) with `application/json` schema constraints and strict **Zod** validation.
   - API keys remain strictly server-side (`GEMINI_API_KEY`). No login or database is used in this stateless MVP.

3. **4-Tier Evidence Verification Engine (Improvement A)**
   - Independently checks every AI-proposed `sourceQuote` against the preserved verbatim request and computes exact character offsets `[startIndex, endIndex]`:
     - `EXACT`: verbatim substring match.
     - `NORMALISED`: case, whitespace, smart-quote, dash, and punctuation-normalized offset-mapped match.
     - `TYPO_TOLERANT`: token-window alignment with bounded Damerau-Levenshtein distance and bigram safeguards (`similarity >= 0.72`).
     - `HINGLISH_AWARE`: bidirectional Romanized Hindi-English equivalence mapping (e.g., `abhi nahi chahiye`, `baad me`, `hafte`, `sasta`, `banwana`).
     - `NO_RELIABLE_MATCH`: unsupported quotes are blocked from `CONFIRMED` and flagged for human review.
   - Deterministic guardrails also catch **negation/polarity inversion** (e.g., `"We do not need online payments at this stage"`), **conditional/future phrasing** (`"Maybe add user login later"`), and **unclarified vague terms**.

4. **Split-Screen Evidence Inspection**
   - **Left pane:** exact unmodified client message with interactive color-coded highlights.
   - **Right pane:** structured findings with classification badges, evidence tier, verification notes, guardrail overrides, and human review controls (`Approve`, `Confirm`, `Unclear`, `Exclusion`). Clicking any finding highlights its source phrase; clicking any highlight focuses the linked finding.

5. **Contradiction & Scope-Tension Review (Improvement B)**
   - Surfaces logical contradictions (conflicting payment inclusion vs. exclusion, conflicting page counts such as `5 pages` vs. `homepage and two additional pages`, conflicting delivery timelines) separately from **Scope Tensions** (broad platform ambition vs. tight budget or tomorrow turnaround). Both sides are quoted verbatim and linked to clarification questions.

6. **Domain-Aware Clarification Checklists (Improvement C)**
   - Generates tailored checklists for `Website`, `Web Application`, `Mobile Application`, `UI/UX`, and `Other`. Absent areas are explicitly marked as **Missing Decisions / Recommended Clarification Areas**, never as confirmed client scope.

7. **Prioritised Client Questions & Editable 10-Section Project Brief**
   - `HIGH` / `MEDIUM` / `LOW` clarification questions tied directly to ambiguities, missing decisions, contradictions, and checklist gaps — individually selectable and copy-ready.
   - 10-section document brief keeping **Client-Stated Verified Facts** separate from **User Edits**, defaulting unresolved sections to `"To be confirmed."`, with copy and `.md` export.

---

## Technology Stack & External Services

- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS v4
- **Validation:** Zod (`src/lib/schemas.ts`)
- **AI Extraction:** Google Gemini API (`@google/genai`), model `gemini-2.5-flash` (overridable via `GEMINI_MODEL`)
- **Icons:** `lucide-react`
- **Testing:** Vitest (`tests/*.test.ts`)
- **Deployment Target:** Vercel

---

## Architecture Overview

See [docs/architecture.md](docs/architecture.md) for the full layered pipeline diagram and module responsibilities.

```text
src/
├── app/
│   ├── api/analyze/route.ts       # Server endpoint: Zod validation -> pipeline -> error handling
│   ├── api/health/route.ts        # Readiness & configured model disclosure
│   └── page.tsx                   # Client workspace state & live brief synchronization
├── components/                    # AppShell, RequestInputPanel, SplitEvidenceView, ContradictionBanner,
│                                  # DomainChecklistPanel, QuestionsPanel, BriefEditorPanel
└── lib/
    ├── preanalysis/               # Deterministic lexicon & signal scanner
    ├── ai/                        # Prompt builder & Gemini JSON client
    ├── verification/              # Normalize, 4-tier evidence matcher, guardrails, contradictions, checklists
    └── output/                    # Prioritised question ranker & 10-section brief builder
```

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template and configure your server-side Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. Run automated tests and typechecking:
   ```bash
   npm run typecheck
   npm test
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

---

## Known Limitations

- **Cross-lingual & Hinglish scope:** The Hinglish matcher uses a curated bilingual equivalence dictionary for common client expressions; uncommon regional phrasing or idioms outside the lexicon will fall back to `NO_RELIABLE_MATCH` and require human review.
- **Semantic interpretation vs. string matching:** Verifying that a phrase exists in the source text does not guarantee an LLM interpreted subtle sarcasm or implied dependencies correctly; human oversight remains mandatory before sending a brief.
- **Stateless MVP:** By design, no login or database persistence is included; refreshing the browser clears the active session. Export as Markdown or copy before closing.
- **Live AI requirement:** Because BriefReady never substitutes fabricated output on API errors, live extraction requires a valid `GEMINI_API_KEY` on the server.

---

## Team & Contribution Structure

**Team:** Unnati Kosambi & Chintvi Shah (We Code Coders Hackathon)

- **Unnati Kosambi:** Requirement classification design, Gemini extraction prompt & Zod schemas, vague-term lexicon, 4-tier evidence verification engine, negation/contradiction guardrails, and scenario test suite.
- **Chintvi Shah:** Editorial UI design, AppShell navigation rail, Request Intake workspace, split-screen source highlighting & bidirectional inspection, domain checklist UI, prioritised question copy workflow, and 10-section brief editor.
- **Shared:** System architecture, `/api/analyze` integration, end-to-end verification, debugging, documentation, and deployment.

### AI Assistance & Tooling Disclosure
- Reused open-source packages: Next.js, React, Tailwind CSS, Zod, `@google/genai`, `lucide-react`, and Vitest.
- AI coding assistance was used during development alongside manual review, deterministic verification design, and automated testing.
