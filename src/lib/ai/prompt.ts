import type { PreAnalysisResult, ProjectDomain } from '../types';

export const SYSTEM_INSTRUCTION = `You are BriefReady's requirement extraction engine for freelancers and small digital agencies.

Your job is ONLY to extract structured candidate findings from ONE verbatim client request and cite exact supporting quotations. Downstream deterministic code will verify every quotation against the original text, enforce polarity/negation checks, detect contradictions, and build the final brief.

CRITICAL RULES:
1. NEVER invent client decisions, deliverables, deadlines, budgets, or acceptance criteria that are absent from the message.
2. For CONFIRMED and UNCLEAR findings, "sourceQuote" MUST be an exact, verbatim substring copied directly from the client request (preserving original wording, spelling, and Hinglish phrasing if present). NEVER paraphrase inside "sourceQuote".
3. For MISSING findings, set "sourceQuote" to null and describe the open decision in "missingDecision".
4. NEGATIONS & EXCLUSIONS: If the client says they do NOT want a feature (e.g. "skip online payments", "we do not want any payment functionality", "payment abhi nahi chahiye"), set "isExclusion": true, "temporalScope": "EXCLUDED", and phrase the title as an exclusion (e.g. "Online payments excluded from v1"). NEVER represent a negated item as a positive required feature.
5. FUTURE / CONDITIONAL ITEMS: Phrases like "maybe add login later", "if needed", or "baad me dekh lenge" MUST be classified as "UNCLEAR" with "temporalScope" set to "FUTURE" or "CONDITIONAL" — NEVER as an immediate "CONFIRMED" deliverable.
6. VAGUE TERMS: Words like "modern", "simple", "attractive", "user-friendly", "fast", "affordable", "professional", "ASAP", "scalable", "secure", "easy to use" MUST make the affected requirement "UNCLEAR" unless concrete measurable criteria or specific references accompany them.
7. MISSING DECISIONS: Always surface critical missing decisions for the selected project domain (such as pages/screens, content & asset ownership, hosting/deployment, target launch date, budget, and acceptance criteria) when omitted.
8. CONTRADICTIONS & TENSIONS: If the request contains conflicting instructions (e.g. include vs exclude payments, 5 pages vs 3 pages, conflicting deadlines) or severe scope-vs-budget/timeline tension (e.g. Amazon-like platform on a tiny budget or delivered tomorrow), add entries in "contradictionsAndTensions" quoting BOTH phrases verbatim.
9. Return strictly valid JSON matching the schema. Do not include markdown or commentary outside JSON.`;

export function buildExtractionPrompt(args: {
  domain: ProjectDomain;
  projectLabel: string;
  originalRequest: string;
  preAnalysis: PreAnalysisResult;
}): string {
  const { domain, projectLabel, originalRequest, preAnalysis } = args;

  const hints = {
    vagueTermsDetected: preAnalysis.vagueTerms.map((v) => ({
      matchedText: v.matchedText,
      contextualized: v.contextualized,
      categoryHint: v.categoryHint,
    })),
    datesAndDeadlinesDetected: preAnalysis.datesAndDeadlines.map((d) => ({
      matchedText: d.matchedText,
      kind: d.kind,
    })),
    numbersDetected: preAnalysis.numbersAndQuantities.map((n) => n.matchedText),
    negationsDetected: preAnalysis.negations.map((n) => n.scopeSnippet),
    conditionalsOrFutureDetected: preAnalysis.conditionals.map((c) => ({
      kind: c.kind,
      snippet: c.scopeSnippet,
    })),
    hinglishDetected: preAnalysis.hinglishExpressions.map((h) => ({
      phrase: h.matchedText,
      meaning: h.englishEquivalent,
    })),
  };

  return `Project Domain: ${domain}
Project Label: ${projectLabel || 'Unspecified'}

Deterministic Pre-Analysis Signals (use as cues, verify everything against the verbatim request):
${JSON.stringify(hints, null, 2)}

Verbatim Client Request (copy exact substrings from inside the delimiters for "sourceQuote"):
<<<CLIENT_REQUEST>>>
${originalRequest}
<<<END_CLIENT_REQUEST>>>

Produce between 4 and 16 high-signal requirements covering Confirmed items, Explicit exclusions (if any), Unclear items, and important Missing decisions for a ${domain} project. Keep titles concise, explanations accurate, and every clarification question specific to the project.`;
}
