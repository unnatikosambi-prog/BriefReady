# BriefReady Architecture

## Separation of Responsibilities

BriefReady separates **probabilistic AI extraction** from **deterministic verification** and **human final judgement**:

1. **Request Intake (`src/components/RequestInputPanel.tsx`)**
   - Captures `projectLabel`, `domain`, and verbatim `requestText`.
   - Never mutates `requestText` or overwrites it with normalized text.

2. **Deterministic Pre-Analysis (`src/lib/preanalysis/engine.ts`)**
   - Scans `requestText` before calling Gemini:
     - **Vague-term lexicon** (`modern`, `simple`, `attractive`, `user-friendly`, `fast`, `affordable`, `professional`, `ASAP`, `scalable`, `secure`, `easy to use`, `clean`) with clause-level contextual anchor checks (`contextualized: true` when concrete metrics, enumerations, or references accompany the word).
     - **Dates & deadlines** (ISO/calendar dates, relative phrases like `in 2 weeks` / `5 din`, vague urgency like `ASAP`).
     - **Numbers & quantities** (digits + English/Hinglish number words).
     - **Negations, conditionals/future cues, scope restrictions, and Hinglish expressions**.

3. **Server-Side AI Extraction (`src/lib/ai/gemini.ts`)**
   - Calls `gemini-2.5-flash` via `@google/genai` with `responseMimeType: 'application/json'` and `responseJsonSchema`.
   - Enforces a 30-second timeout (`AbortController`) and structured error taxonomy (`MISSING_API_KEY`, `RATE_LIMIT`, `TIMEOUT`, `MALFORMED_AI_RESPONSE`, `UPSTREAM_ERROR`).
   - Validates raw JSON strictly through `AIExtractionPayloadSchema` (`src/lib/schemas.ts`).

4. **Deterministic Evidence Verification (`src/lib/verification/evidence.ts`)**
   - Verifies every `sourceQuote` independently and calculates character offsets `[startIndex, endIndex]` in the verbatim source text:
     1. `EXACT`: `indexOf` substring match.
     2. `NORMALISED`: character-mapped case, whitespace, smart-quote, dash, and punctuation normalization.
     3. `TYPO_TOLERANT`: monotonic token-window alignment with Damerau-Levenshtein distance + bigram Dice safeguards (`>= 0.72`).
     4. `HINGLISH_AWARE`: Romanized Hindi-English equivalence clusters (`>= 0.70`), always flagged for human review.
     5. `NO_RELIABLE_MATCH`: rejects unsupported quotes (`verified: false`).

5. **Classification & Polarity Guardrails (`src/lib/verification/classification.ts`)**
   - Blocks `CONFIRMED` if `evidence.verified === false`.
   - Checks a local prefix/clause window around matched offsets for negation cues (`do not`, `skip`, `without`, `no <item>`, `nahi`, `mat`). If the AI ignored negation, marks `POLARITY_ALERT`, flips `isExclusion: true`, and keeps the feature out of confirmed functionality.
   - Downgrades conditional/future phrasing (`maybe`, `later`, `phase 2`, `baad me`) and unclarified vague terms from `CONFIRMED` to `UNCLEAR`.

6. **Contradiction & Scope-Tension Engine (`src/lib/verification/contradictions.ts`)**
   - Validates AI contradiction candidates by requiring BOTH sides to match verbatim source text.
   - Runs deterministic checks for:
     - Topic polarity conflicts (e.g., `"include online payments"` vs. `"do not want any payment functionality"`).
     - Numeric/page conflicts (including additive phrases like `"homepage and two additional pages"` = 3 vs. `"five-page website"` = 5).
     - Conflicting delivery timelines (distinguishing asset handover dates from launch deadlines).
     - Scope tensions (`SCOPE_TENSION`) separating infeasible budget/timeline constraints from logical contradictions.

7. **Domain Checklists, Questions & Brief (`src/lib/verification/checklists.ts`, `src/lib/output/`)**
   - Maps verified requirements onto domain templates (`Website`, `Web Application`, `Mobile Application`, `UI/UX`, `Other`) and marks absent items strictly as `MISSING_DECISION`.
   - Ranks `HIGH` / `MEDIUM` / `LOW` client clarification questions linked to requirements or conflicts.
   - Generates a 10-section Project Brief keeping verified client-stated facts strictly isolated from user edits and marking unresolved fields `"To be confirmed."`.
