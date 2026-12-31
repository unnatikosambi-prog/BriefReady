import type {
  ConditionalSignal,
  DateDeadlineSignal,
  DeliverableSignal,
  HinglishSignal,
  NegationSignal,
  NumberQuantitySignal,
  PreAnalysisResult,
  ScopeRestrictionSignal,
  VagueTermSignal,
} from '../types';
import {
  CONDITIONAL_PATTERNS,
  DELIVERABLE_PHRASES,
  HINGLISH_LEXICON,
  NEGATION_PATTERNS,
  NUMBER_WORD_MAP,
  VAGUE_TERM_LEXICON,
} from './lexicon';

function getClauseContext(text: string, start: number, end: number): string {
  // Expand to nearest sentence/clause boundaries within ±90 chars
  let left = Math.max(0, start - 80);
  let right = Math.min(text.length, end + 80);

  const leftSlice = text.slice(left, start);
  const lastBreak = Math.max(
    leftSlice.lastIndexOf('.'),
    leftSlice.lastIndexOf(';'),
    leftSlice.lastIndexOf('\n')
  );
  if (lastBreak !== -1) {
    left = left + lastBreak + 1;
  }

  const rightSlice = text.slice(end, right);
  const nextBreakCandidates = [
    rightSlice.indexOf('.'),
    rightSlice.indexOf(';'),
    rightSlice.indexOf('\n'),
  ].filter((idx) => idx !== -1);
  if (nextBreakCandidates.length > 0) {
    right = end + Math.min(...nextBreakCandidates) + 1;
  }

  return text.slice(left, right).trim();
}

function getAfterSnippet(text: string, index: number, maxLen = 65): string {
  const slice = text.slice(index, Math.min(text.length, index + maxLen));
  const stop = slice.search(/[.;\n]/);
  return (stop === -1 ? slice : slice.slice(0, stop)).trim();
}

export function runPreAnalysis(originalText: string): PreAnalysisResult {
  const vagueTerms: VagueTermSignal[] = [];
  const datesAndDeadlines: DateDeadlineSignal[] = [];
  const numbersAndQuantities: NumberQuantitySignal[] = [];
  const deliverablePhrases: DeliverableSignal[] = [];
  const negations: NegationSignal[] = [];
  const conditionals: ConditionalSignal[] = [];
  const scopeRestrictions: ScopeRestrictionSignal[] = [];
  const hinglishExpressions: HinglishSignal[] = [];

  // 1. Vague-term lexicon with context-aware evaluation
  const seenVagueOffsets = new Set<string>();
  for (const entry of VAGUE_TERM_LEXICON) {
    for (const pattern of entry.patterns) {
      const regex = new RegExp(pattern.source, pattern.flags);
      let match: RegExpExecArray | null;
      while ((match = regex.exec(originalText)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
        const key = `${start}:${end}`;
        if (seenVagueOffsets.has(key)) continue;
        seenVagueOffsets.add(key);

        const clause = getClauseContext(originalText, start, end);
        const contextualized = entry.contextualAnchors.some((anchor) => anchor.test(clause));

        vagueTerms.push({
          id: `vague-${vagueTerms.length + 1}`,
          term: entry.canonical,
          canonical: entry.canonical,
          matchedText: match[0],
          startIndex: start,
          endIndex: end,
          contextualized,
          contextNote: contextualized
            ? 'Qualified by concrete criteria, numbers, or references in the surrounding clause.'
            : entry.defaultReason,
          categoryHint: entry.categoryHint,
        });
      }
    }
  }

  // 2. Dates, relative deadlines, and vague urgency
  const datePatterns: Array<{
    regex: RegExp;
    kind: DateDeadlineSignal['kind'];
    daysFn: (m: RegExpExecArray) => number | null;
  }> = [
    {
      regex: /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g,
      kind: 'EXPLICIT_DATE',
      daysFn: () => null,
    },
    {
      regex: /\b(?:by\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?\b/gi,
      kind: 'EXPLICIT_DATE',
      daysFn: () => null,
    },
    {
      regex: /\b(?:by\s+)?\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?\b/gi,
      kind: 'EXPLICIT_DATE',
      daysFn: () => null,
    },
    {
      regex: /\b(?:in|within|by|ready)?\s*(\d+|ek|one|do|two|teen|three|char|four|paanch|five)\s+(days?|din|weeks?|hafte|months?|mahine?)\b/gi,
      kind: 'RELATIVE_DEADLINE',
      daysFn: (m) => {
        const rawNum = m[1].toLowerCase();
        const n = /^\d+$/.test(rawNum) ? Number(rawNum) : NUMBER_WORD_MAP[rawNum] ?? null;
        if (n === null) return null;
        const unit = m[2].toLowerCase();
        if (unit.startsWith('day') || unit === 'din') return n;
        if (unit.startsWith('week') || unit.startsWith('haft')) return n * 7;
        if (unit.startsWith('month') || unit.startsWith('mahin')) return n * 30;
        return null;
      },
    },
    {
      regex: /\b(?:tomorrow|kal|next\s+week|next\s+month|this\s+friday|by\s+friday|end\s+of\s+(?:this\s+)?(?:week|month))\b/gi,
      kind: 'RELATIVE_DEADLINE',
      daysFn: (m) => {
        const v = m[0].toLowerCase();
        if (v === 'tomorrow' || v === 'kal') return 1;
        if (v.includes('week')) return 7;
        if (v.includes('month')) return 30;
        return 5;
      },
    },
    {
      regex: /\b(?:asap|as\s+soon\s+as\s+possible|urgently|jaldi(?:\s+se)?|turant|immediately)\b/gi,
      kind: 'VAGUE_URGENCY',
      daysFn: () => null,
    },
  ];

  const seenDateOffsets = new Set<string>();
  for (const dp of datePatterns) {
    const regex = new RegExp(dp.regex.source, dp.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlap = [...seenDateOffsets].some((k) => {
        const [s, e] = k.split(':').map(Number);
        return start < e && end > s;
      });
      if (overlap) continue;
      seenDateOffsets.add(`${start}:${end}`);

      datesAndDeadlines.push({
        id: `date-${datesAndDeadlines.length + 1}`,
        matchedText: match[0].trim(),
        startIndex: start,
        endIndex: end,
        kind: dp.kind,
        normalizedDaysEstimate: dp.daysFn(match),
      });
    }
  }

  // 3. Numbers and quantities
  const numRegex =
    /\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|do|teen|char|paanch)\s*-?\s*(pages?|screens?|days?|din|weeks?|hafte|months?|mahine?|users?|modules?|features?|languages?|inr|usd|rs)?\b/gi;
  let numMatch: RegExpExecArray | null;
  while ((numMatch = numRegex.exec(originalText)) !== null) {
    const rawNum = numMatch[1].toLowerCase();
    const val = /^\d/.test(rawNum) ? Number(rawNum) : NUMBER_WORD_MAP[rawNum];
    if (val === undefined || Number.isNaN(val)) continue;
    const unit = numMatch[2] ? numMatch[2].toLowerCase() : null;
    // Skip bare "one" or "do" when unattached to a unit unless clearly numeric
    if (!/^\d/.test(rawNum) && !unit) continue;

    numbersAndQuantities.push({
      id: `num-${numbersAndQuantities.length + 1}`,
      matchedText: numMatch[0].trim(),
      value: val,
      unit,
      startIndex: numMatch.index,
      endIndex: numMatch.index + numMatch[0].length,
      contextSnippet: getClauseContext(originalText, numMatch.index, numMatch.index + numMatch[0].length),
    });
  }

  // 4. Deliverable phrases
  const seenDeliverableOffsets = new Set<string>();
  for (const dp of DELIVERABLE_PHRASES) {
    const regex = new RegExp(dp.regex.source, dp.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const key = `${start}:${end}`;
      if (seenDeliverableOffsets.has(key)) continue;
      seenDeliverableOffsets.add(key);

      deliverablePhrases.push({
        id: `deliv-${deliverablePhrases.length + 1}`,
        matchedText: match[0],
        startIndex: start,
        endIndex: end,
        inferredSubject: dp.subject,
      });
    }
  }

  // 5. Negations
  const seenNegOffsets = new Set<string>();
  for (const np of NEGATION_PATTERNS) {
    const regex = new RegExp(np.regex.source, np.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlap = [...seenNegOffsets].some((k) => {
        const [s, e] = k.split(':').map(Number);
        return start < e && end > s;
      });
      if (overlap) continue;
      seenNegOffsets.add(`${start}:${end}`);

      negations.push({
        id: `neg-${negations.length + 1}`,
        cue: np.cue,
        matchedText: match[0],
        startIndex: start,
        endIndex: end,
        scopeSnippet: getAfterSnippet(originalText, start, 70),
      });
    }
  }

  // 6. Conditional and future expressions
  const seenCondOffsets = new Set<string>();
  for (const cp of CONDITIONAL_PATTERNS) {
    const regex = new RegExp(cp.regex.source, cp.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const key = `${start}:${end}`;
      if (seenCondOffsets.has(key)) continue;
      seenCondOffsets.add(key);

      conditionals.push({
        id: `cond-${conditionals.length + 1}`,
        cue: cp.cue,
        matchedText: match[0],
        startIndex: start,
        endIndex: end,
        kind: cp.kind,
        scopeSnippet: getClauseContext(originalText, start, end),
      });
    }
  }

  // 7. Scope restrictions (budget caps, extreme timeline pressure, explicit limits)
  const restrictionPatterns: Array<{
    regex: RegExp;
    kind: ScopeRestrictionSignal['kind'];
  }> = [
    {
      regex: /\b(?:very\s+small\s+budget|tight\s+budget|budget\s+tight|low\s+budget|keep\s+it\s+affordable|sasta|cheap|under\s*[$₹]\s*\d+)\b/gi,
      kind: 'BUDGET_CAP',
    },
    {
      regex: /\b(?:deliver\s+(?:it\s+)?tomorrow|by\s+tomorrow|tomorrow\b|in\s+[1-5]\s+(?:days?|din)|[1-5]\s+din\s+me|within\s+\d+\s*hours?|launch\s+asap)\b/gi,
      kind: 'TIMELINE_PRESSURE',
    },
    {
      regex: /\b(?:at\s+this\s+stage|for\s+now|in\s+v1|mvp\s+only|sufficient\s+for\s+launch|abhi\s+ke\s+liye|filhal)\b/gi,
      kind: 'EXPLICIT_LIMIT',
    },
  ];

  for (const rp of restrictionPatterns) {
    const regex = new RegExp(rp.regex.source, rp.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      scopeRestrictions.push({
        id: `scope-${scopeRestrictions.length + 1}`,
        matchedText: match[0],
        startIndex: match.index,
        endIndex: match.index + match[0].length,
        kind: rp.kind,
      });
    }
  }

  // 8. Hinglish expressions
  const seenHinglishOffsets = new Set<string>();
  for (const hl of HINGLISH_LEXICON) {
    const regex = new RegExp(hl.pattern.source, hl.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlap = [...seenHinglishOffsets].some((k) => {
        const [s, e] = k.split(':').map(Number);
        return start < e && end > s;
      });
      if (overlap) continue;
      seenHinglishOffsets.add(`${start}:${end}`);

      hinglishExpressions.push({
        id: `hinglish-${hinglishExpressions.length + 1}`,
        matchedText: match[0],
        englishEquivalent: hl.englishEquivalent,
        startIndex: start,
        endIndex: end,
        role: hl.role,
      });
    }
  }

  const trimmed = originalText.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  return {
    originalText,
    characterCount: originalText.length,
    wordCount,
    vagueTerms,
    datesAndDeadlines,
    numbersAndQuantities,
    deliverablePhrases,
    negations,
    conditionals,
    scopeRestrictions,
    hinglishExpressions,
    summary: {
      unclarifiedVagueCount: vagueTerms.filter((v) => !v.contextualized).length,
      contextualizedVagueCount: vagueTerms.filter((v) => v.contextualized).length,
      negationCount: negations.length,
      conditionalOrFutureCount: conditionals.length,
      hinglishCount: hinglishExpressions.length,
      hasExplicitDeadline: datesAndDeadlines.some((d) => d.kind !== 'VAGUE_URGENCY'),
      hasBudgetMention:
        /[$₹€£]\s*\d+|\bbudget\b|\bsasta\b|\baffordable\b|\bcheap\b|\bpricing\b|\bcost\b/i.test(
          originalText
        ),
    },
  };
}
