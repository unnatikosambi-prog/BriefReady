# BriefReady Testing & Known Limitations

## Automated Verification Suite

BriefReady includes three Vitest test suites under `tests/`:

1. **`tests/evidence.unit.test.ts`** — Evidence Verification & Pre-Analysis Unit Tests:
   - Exact substring matching with verbatim character offsets.
   - Normalised matching across casing, whitespace, smart quotes, dashes, and punctuation.
   - Typo-tolerant matching (`TYPO_TOLERANT`) using Damerau-Levenshtein distance and bigram safeguards.
   - Hinglish-aware matching (`HINGLISH_AWARE`) supporting Romanized Hindi-English phrasing and SOV/SVO word-order alignment, while flagging cross-lingual matches for human review.
   - Rejection of fabricated/unsupported AI claims (`NO_RELIABLE_MATCH`).
   - Context-aware vague-term evaluation (`contextualized: true` when concrete metrics/dates accompany words like `simple` or `fast`).

2. **`tests/engine.scenarios.test.ts`** — 12 End-to-End Scenarios & Guardrail Stress Tests:
   - Scenario 1: Clearly specified website request (verbatim preservation, exact matching, brief generation).
   - Scenario 2: Vague request (`modern`, `simple`, `ASAP`) blocking false `CONFIRMED` statuses.
   - Scenario 3: Missing pages and deadlines surfaced in domain checklist and brief (`To be confirmed.`).
   - Scenario 4: Explicit exclusions + adversarial test verifying negation/polarity inversion detection (`POLARITY_ALERT`).
   - Scenario 5: Contradictory payment instructions + conflicting page counts (`five-page website` vs `homepage and two additional pages`).
   - Scenario 6: Conditional/future functionality (`Maybe add user login later`) prevented from becoming immediate v1 confirmed scope.
   - Scenario 7: Spelling mistakes matched via `TYPO_TOLERANT`.
   - Scenario 8: Hinglish WhatsApp request (`Humein ek simple sa website banwana hai...`) with `HINGLISH_AWARE` matching and human review flag.
   - Scenario 9: Conflicting delivery timelines (`3 days` vs `4 weeks`).
   - Scenario 10: Minimal request with almost no meaningful info (`Make something good for my business.`) catching hallucinated deliverables (`FLAGGED_UNSUPPORTED`).
   - Scenario 11: Scope tension (`complete e-commerce platform similar to Amazon with a very small budget and deliver it tomorrow`) distinguished from logical contradictions (`SCOPE_TENSION`).
   - Scenario 12: Repeated analysis consistency and brief editing isolation (`userNotes` kept separate from `clientStatedFacts`).

3. **`tests/api.analyze.test.ts`** — API & Schema Validation Tests:
   - Empty, whitespace-only, and >20,000 character request rejection.
   - Malformed AI JSON, empty AI text, missing fields, and invalid classification enum rejection.
   - `/api/analyze` 400 validation errors and honest 503 `MISSING_API_KEY` failure (never substituting fabricated output).

---

## Known Limitations

- **Curated Hinglish Coverage:** The `HINGLISH_AWARE` verifier relies on a deterministic bilingual equivalence dictionary covering frequent freelance/client Hindi-English expressions and spelling variants. Unlisted regional slang or pure Hindi sentences outside this lexicon will safely fall back to `NO_RELIABLE_MATCH` and require human review.
- **Quote Presence vs. Semantic Nuance:** Deterministic offset verification confirms *where* a phrase appears and inspects surrounding negation/conditional cues, but subtle sarcasm or implied dependencies across distant paragraphs still require freelancer review.
- **Stateless MVP:** By design, no login or database persistence is included. Refreshing the browser clears the active workspace; users should copy or export the `.md` brief before leaving.
- **Server API Key Requirement:** Live extraction requires a valid `GEMINI_API_KEY` configured on the server. When unavailable, rate-limited, or malformed, BriefReady returns a structured error and allows retry without simulating AI results.

