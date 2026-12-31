import type { AIContradictionCandidate } from '../schemas';
import { NUMBER_WORD_MAP } from '../preanalysis/lexicon';
import type {
  ContradictionOrTension,
  PreAnalysisResult,
  VerifiedRequirement,
} from '../types';
import { verifyEvidenceQuote } from './evidence';

interface TopicRule {
  topic: string;
  label: string;
  pattern: RegExp;
}

const CONTRADICTION_TOPICS: TopicRule[] = [
  {
    topic: 'payments',
    label: 'Online payments',
    pattern: /\b(?:online\s+payments?|payment\s+functionality|payment\s+gateway|payments?|checkout|razorpay|stripe|bhugtan)\b/i,
  },
  {
    topic: 'authentication',
    label: 'User login / accounts',
    pattern: /\b(?:user\s+login|login|authentication|user\s+accounts?|sign\s*up)\b/i,
  },
  {
    topic: 'blog_cms',
    label: 'Blog / CMS',
    pattern: /\b(?:blog|cms|content\s+management)\b/i,
  },
  {
    topic: 'admin_panel',
    label: 'Admin dashboard',
    pattern: /\b(?:admin\s+panel|admin\s+dashboard)\b/i,
  },
  {
    topic: 'booking',
    label: 'Booking system',
    pattern: /\b(?:booking\s+system|appointments?|reservations?)\b/i,
  },
  {
    topic: 'ecommerce',
    label: 'E-commerce functionality',
    pattern: /\b(?:e[-\s]?commerce|shopping\s+cart|online\s+store)\b/i,
  },
];

const NEGATION_CLAUSE_REGEX =
  /\b(?:do\s+not|don['’]t|does\s+not|doesn['’]t|not\s+(?:want|need|needed|required|include)|no\s+(?:payment|payments|login|auth|accounts|blog|cms|booking|admin)|skip|without|exclude|excluding|nahi|nhi|mat)\b/i;

const CONDITIONAL_CLAUSE_REGEX = /\b(?:maybe|later|phase\s*2|v2|if\s+customers|baad\s+me)\b/i;

function splitClausesWithOffsets(text: string): Array<{ text: string; start: number; end: number }> {
  const clauses: Array<{ text: string; start: number; end: number }> = [];
  // Split on sentence punctuation, semicolons, newlines, or ", and " / " but "
  const boundaryRegex = /(?:[.;!\n]+|,\s+(?:and|but|however)\s+|\s+(?:but|however)\s+)/gi;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = boundaryRegex.exec(text)) !== null) {
    const raw = text.slice(lastIdx, match.index);
    const trimmed = raw.trim();
    if (trimmed.length > 0) {
      const leadingSpaces = raw.indexOf(trimmed);
      clauses.push({
        text: trimmed,
        start: lastIdx + leadingSpaces,
        end: lastIdx + leadingSpaces + trimmed.length,
      });
    }
    lastIdx = match.index + match[0].length;
  }

  const tailRaw = text.slice(lastIdx);
  const tailTrimmed = tailRaw.trim();
  if (tailTrimmed.length > 0) {
    const leadingSpaces = tailRaw.indexOf(tailTrimmed);
    clauses.push({
      text: tailTrimmed,
      start: lastIdx + leadingSpaces,
      end: lastIdx + leadingSpaces + tailTrimmed.length,
    });
  }

  return clauses;
}

function parseNumberWordOrDigit(raw: string): number | null {
  const lower = raw.toLowerCase();
  if (/^\d+$/.test(lower)) return Number(lower);
  return NUMBER_WORD_MAP[lower] ?? null;
}

function findMatchingRequirementIds(
  requirements: VerifiedRequirement[],
  quoteStart: number | null,
  quoteEnd: number | null,
  keywords: RegExp
): string[] {
  const ids: string[] = [];
  for (const req of requirements) {
    const overlaps =
      quoteStart !== null &&
      quoteEnd !== null &&
      req.evidence.startIndex !== null &&
      req.evidence.endIndex !== null &&
      req.evidence.startIndex < quoteEnd &&
      req.evidence.endIndex > quoteStart;

    if (overlaps || keywords.test(`${req.title} ${req.explanation}`)) {
      ids.push(req.id);
    }
  }
  return ids;
}

function isDuplicateConflict(
  existing: ContradictionOrTension[],
  quoteA: string,
  quoteB: string
): boolean {
  const normA = quoteA.toLowerCase().trim();
  const normB = quoteB.toLowerCase().trim();
  return existing.some((item) => {
    const ea = (item.statementA.evidence.matchedText ?? item.statementA.quote).toLowerCase().trim();
    const eb = (item.statementB.evidence.matchedText ?? item.statementB.quote).toLowerCase().trim();
    const directOverlap =
      (ea.includes(normA) || normA.includes(ea)) && (eb.includes(normB) || normB.includes(eb));
    const swappedOverlap =
      (ea.includes(normB) || normB.includes(ea)) && (eb.includes(normA) || normA.includes(eb));
    return directOverlap || swappedOverlap;
  });
}

/**
 * Runs Improvement B: Contradiction and Scope-Tension Review.
 * Validates AI contradiction candidates and runs deterministic checks for polarity conflicts,
 * conflicting page/screen counts, conflicting timelines, and unrealistic scope-vs-budget/timeline tensions.
 */
export function detectContradictionsAndTensions(
  originalText: string,
  preAnalysis: PreAnalysisResult,
  requirements: VerifiedRequirement[],
  aiCandidates: AIContradictionCandidate[]
): ContradictionOrTension[] {
  const results: ContradictionOrTension[] = [];

  // 1. Validate AI-proposed contradictions/tensions (both quotes MUST exist in original text)
  for (const cand of aiCandidates) {
    const evA = verifyEvidenceQuote(originalText, cand.quoteA);
    const evB = verifyEvidenceQuote(originalText, cand.quoteB);
    if (!evA.verified || !evB.verified) continue;
    if (isDuplicateConflict(results, evA.matchedText ?? cand.quoteA, evB.matchedText ?? cand.quoteB)) {
      continue;
    }

    const affectedA = findMatchingRequirementIds(
      requirements,
      evA.startIndex,
      evA.endIndex,
      new RegExp(cand.labelA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    );
    const affectedB = findMatchingRequirementIds(
      requirements,
      evB.startIndex,
      evB.endIndex,
      new RegExp(cand.labelB.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    );
    const affected = Array.from(new Set([...affectedA, ...affectedB]));

    results.push({
      id: `conflict-${results.length + 1}`,
      kind: cand.kind,
      severity: cand.severity,
      subtype:
        cand.kind === 'SCOPE_TENSION'
          ? /budget|cost|afford|cheap|sasta/i.test(`${cand.title} ${cand.explanation}`)
            ? 'BUDGET_SCOPE_TENSION'
            : 'TIMELINE_SCOPE_TENSION'
          : /page|screen|count|number/i.test(`${cand.title} ${cand.explanation}`)
            ? 'NUMERIC_CONFLICT'
            : /date|deadline|week|day|tomorrow|month|timeline/i.test(`${cand.title} ${cand.explanation}`)
              ? 'TIMELINE_CONFLICT'
              : 'POLARITY_CONFLICT',
      title: cand.title,
      explanation: cand.explanation,
      statementA: {
        quote: evA.matchedText ?? cand.quoteA,
        label: cand.labelA,
        evidence: evA,
      },
      statementB: {
        quote: evB.matchedText ?? cand.quoteB,
        label: cand.labelB,
        evidence: evB,
      },
      affectedRequirementIds: affected,
      clarificationQuestion: cand.clarificationQuestion,
      needsReview: true,
    });
  }

  const clauses = splitClausesWithOffsets(originalText);

  // 2. Deterministic Polarity Contradiction Detection (e.g., "Include online payments" vs "do not want any payment functionality")
  for (const topic of CONTRADICTION_TOPICS) {
    const positiveClauses = clauses.filter(
      (c) =>
        topic.pattern.test(c.text) &&
        !NEGATION_CLAUSE_REGEX.test(c.text) &&
        !CONDITIONAL_CLAUSE_REGEX.test(c.text)
    );
    const negativeClauses = clauses.filter(
      (c) => topic.pattern.test(c.text) && NEGATION_CLAUSE_REGEX.test(c.text)
    );

    if (positiveClauses.length > 0 && negativeClauses.length > 0) {
      const pos = positiveClauses[0];
      const neg = negativeClauses[0];
      if (!isDuplicateConflict(results, pos.text, neg.text)) {
        const evA = verifyEvidenceQuote(originalText, pos.text);
        const evB = verifyEvidenceQuote(originalText, neg.text);
        const affected = findMatchingRequirementIds(requirements, evA.startIndex, evA.endIndex, topic.pattern)
          .concat(findMatchingRequirementIds(requirements, evB.startIndex, evB.endIndex, topic.pattern));

        results.push({
          id: `conflict-${results.length + 1}`,
          kind: 'CONTRADICTION',
          severity: 'HIGH',
          subtype: 'POLARITY_CONFLICT',
          title: `Conflicting instructions for ${topic.label}`,
          explanation: `One part of the request asks to include ${topic.label.toLowerCase()}, while another part explicitly excludes it.`,
          statementA: {
            quote: evA.matchedText ?? pos.text,
            label: 'Included in request',
            evidence: evA,
          },
          statementB: {
            quote: evB.matchedText ?? neg.text,
            label: 'Excluded in request',
            evidence: evB,
          },
          affectedRequirementIds: Array.from(new Set(affected)),
          clarificationQuestion: `Your message mentions both including and excluding ${topic.label.toLowerCase()} — should ${topic.label.toLowerCase()} be part of v1 or left out for now?`,
          needsReview: true,
        });
      }
    }
  }

  // 3. Deterministic Page / Screen Count Conflict Detection
  // Handles both explicit counts ("five-page website", "5 pages") and additive counts ("homepage and two additional pages" = 3)
  interface CountMention {
    count: number;
    quote: string;
    start: number;
    end: number;
  }

  const pageMentions: CountMention[] = [];
  const directPageRegex =
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|do|teen|char|paanch)\s*[-\s]?pages?\b/gi;
  let pm: RegExpExecArray | null;
  while ((pm = directPageRegex.exec(originalText)) !== null) {
    // Skip "additional pages" here; handled separately as additive
    const prefixCheck = originalText.slice(Math.max(0, pm.index - 28), pm.index + pm[0].length);
    if (/additional\s+pages?/i.test(prefixCheck)) continue;
    const count = parseNumberWordOrDigit(pm[1]);
    if (count !== null) {
      pageMentions.push({
        count,
        quote: pm[0],
        start: pm.index,
        end: pm.index + pm[0].length,
      });
    }
  }

  const additiveHomepageRegex =
    /\b(?:the\s+)?home\s*page\s+(?:and|\+|with)\s+(\d+|one|two|three|four|five|six)\s+(?:additional|other|more|extra)\s+pages?\b/gi;
  while ((pm = additiveHomepageRegex.exec(originalText)) !== null) {
    const extra = parseNumberWordOrDigit(pm[1]);
    if (extra !== null) {
      pageMentions.push({
        count: 1 + extra,
        quote: pm[0],
        start: pm.index,
        end: pm.index + pm[0].length,
      });
    }
  }

  if (pageMentions.length >= 2) {
    const first = pageMentions[0];
    const conflicting = pageMentions.find((m) => m.count !== first.count);
    if (conflicting && !isDuplicateConflict(results, first.quote, conflicting.quote)) {
      const evA = verifyEvidenceQuote(originalText, first.quote);
      const evB = verifyEvidenceQuote(originalText, conflicting.quote);
      const affected = findMatchingRequirementIds(
        requirements,
        evA.startIndex,
        evA.endIndex,
        /\bpages?\b|\bdeliverables?\b/i
      ).concat(
        findMatchingRequirementIds(
          requirements,
          evB.startIndex,
          evB.endIndex,
          /\bpages?\b|\bdeliverables?\b/i
        )
      );

      results.push({
        id: `conflict-${results.length + 1}`,
        kind: 'CONTRADICTION',
        severity: 'HIGH',
        subtype: 'NUMERIC_CONFLICT',
        title: `Conflicting page count (${first.count} vs. ${conflicting.count} pages)`,
        explanation: `The request specifies ${first.count} pages in one place ("${first.quote}") and ${conflicting.count} pages in another ("${conflicting.quote}").`,
        statementA: {
          quote: evA.matchedText ?? first.quote,
          label: `${first.count} pages implied`,
          evidence: evA,
        },
        statementB: {
          quote: evB.matchedText ?? conflicting.quote,
          label: `${conflicting.count} pages implied`,
          evidence: evB,
        },
        affectedRequirementIds: Array.from(new Set(affected)),
        clarificationQuestion: `Could you confirm the exact page count and list of page names for launch (${first.count} pages vs. ${conflicting.count} pages)?`,
        needsReview: true,
      });
    }
  }

  // 4. Deterministic Deadline / Timeline Conflict Detection
  const deliveryDeadlines = preAnalysis.datesAndDeadlines.filter((d) => {
    if (d.kind === 'VAGUE_URGENCY') return false;
    const prefix = originalText.slice(Math.max(0, d.startIndex - 40), d.startIndex).toLowerCase();
    // Distinguish asset handover milestone ("logos by Jan 20") from delivery deadline ("launch by Feb 15")
    if (/\b(?:copy|content|assets?|logos?|images?|materials?|draft)\b/.test(prefix)) {
      return false;
    }
    return true;
  });

  if (deliveryDeadlines.length >= 2) {
    const d1 = deliveryDeadlines[0];
    const d2 = deliveryDeadlines.find((candidate) => {
      if (candidate.matchedText.toLowerCase() === d1.matchedText.toLowerCase()) return false;
      if (d1.normalizedDaysEstimate !== null && candidate.normalizedDaysEstimate !== null) {
        return Math.abs(d1.normalizedDaysEstimate - candidate.normalizedDaysEstimate) >= 4;
      }
      return d1.kind === 'EXPLICIT_DATE' && candidate.kind === 'EXPLICIT_DATE';
    });

    if (d2 && !isDuplicateConflict(results, d1.matchedText, d2.matchedText)) {
      const evA = verifyEvidenceQuote(originalText, d1.matchedText);
      const evB = verifyEvidenceQuote(originalText, d2.matchedText);
      const affected = findMatchingRequirementIds(
        requirements,
        evA.startIndex,
        evA.endIndex,
        /\bdeadline|launch|timeline|delivery\b/i
      );

      results.push({
        id: `conflict-${results.length + 1}`,
        kind: 'CONTRADICTION',
        severity: 'HIGH',
        subtype: 'TIMELINE_CONFLICT',
        title: 'Conflicting delivery timelines stated',
        explanation: `Two different delivery timeframes appear in the request ("${d1.matchedText}" vs. "${d2.matchedText}").`,
        statementA: {
          quote: evA.matchedText ?? d1.matchedText,
          label: 'Timeline A',
          evidence: evA,
        },
        statementB: {
          quote: evB.matchedText ?? d2.matchedText,
          label: 'Timeline B',
          evidence: evB,
        },
        affectedRequirementIds: Array.from(new Set(affected)),
        clarificationQuestion: `Which target date or timeline applies to the final delivery ("${d1.matchedText}" vs. "${d2.matchedText}")?`,
        needsReview: true,
      });
    }
  }

  // 5. Scope-Tension Detection (explicitly distinct from logical contradiction!)
  const heavyScopeMatch = originalText.match(
    /\b(?:complete\s+e[-\s]?commerce(?:\s+platform)?|like\s+amazon|multi[-\s]?vendor|marketplace|full\s+platform|full[-\s]?featured\s+(?:app|platform|website)|e[-\s]?commerce\s+platform)\b/i
  );
  const multiDeliverableScopeText =
    !heavyScopeMatch && preAnalysis.deliverablePhrases.length >= 4
      ? `${preAnalysis.deliverablePhrases[0].matchedText} + ${preAnalysis.deliverablePhrases.length - 1} more modules`
      : null;
  const heavyScopeLabel = heavyScopeMatch?.[0] ?? multiDeliverableScopeText;
  const heavyScopeQuote = heavyScopeMatch?.[0] ?? preAnalysis.deliverablePhrases[0]?.matchedText ?? null;
  const budgetCap = preAnalysis.scopeRestrictions.find((s) => s.kind === 'BUDGET_CAP');
  const timelinePressure = preAnalysis.scopeRestrictions.find((s) => s.kind === 'TIMELINE_PRESSURE');

  if (
    heavyScopeLabel &&
    heavyScopeQuote &&
    budgetCap &&
    !isDuplicateConflict(results, heavyScopeQuote, budgetCap.matchedText)
  ) {
    const evA = verifyEvidenceQuote(originalText, heavyScopeQuote);
    const evB = verifyEvidenceQuote(originalText, budgetCap.matchedText);
    const affected = findMatchingRequirementIds(
      requirements,
      evA.startIndex,
      evA.endIndex,
      /\be-commerce|platform|budget|affordable|sasta\b/i
    );

    results.push({
      id: `conflict-${results.length + 1}`,
      kind: 'SCOPE_TENSION',
      severity: 'HIGH',
      subtype: 'BUDGET_SCOPE_TENSION',
      title: 'Scope tension: Broad scope ambition vs. tight budget constraint',
      explanation:
        'This is not a logical contradiction, but broad scope ("' +
        heavyScopeLabel +
        '") paired with an aggressive cost constraint ("' +
        budgetCap.matchedText +
        '") creates delivery feasibility risk unless Phase 1 scope is narrowed.',
      statementA: {
        quote: evA.matchedText ?? heavyScopeQuote,
        label: 'Broad scope',
        evidence: evA,
      },
      statementB: {
        quote: evB.matchedText ?? budgetCap.matchedText,
        label: 'Budget constraint',
        evidence: evB,
      },
      affectedRequirementIds: Array.from(new Set(affected)),
      clarificationQuestion:
        'What is your target budget range, and which core features are essential for Phase 1 vs. optional if we need to phase delivery?',
      needsReview: true,
    });
  }

  if (
    heavyScopeLabel &&
    heavyScopeQuote &&
    timelinePressure &&
    !isDuplicateConflict(results, heavyScopeQuote, timelinePressure.matchedText)
  ) {
    const evA = verifyEvidenceQuote(originalText, heavyScopeQuote);
    const evB = verifyEvidenceQuote(originalText, timelinePressure.matchedText);
    const affected = findMatchingRequirementIds(
      requirements,
      evA.startIndex,
      evA.endIndex,
      /\be-commerce|platform|deadline|tomorrow|launch|din\b/i
    );

    results.push({
      id: `conflict-${results.length + 1}`,
      kind: 'SCOPE_TENSION',
      severity: 'HIGH',
      subtype: 'TIMELINE_SCOPE_TENSION',
      title: 'Scope tension: Multi-module scope vs. urgent turnaround',
      explanation: `Delivering "${heavyScopeLabel}" alongside "${timelinePressure.matchedText}" is a schedule tension rather than a logical contradiction; MVP phasing must be agreed upfront.`,
      statementA: {
        quote: evA.matchedText ?? heavyScopeQuote,
        label: 'Broad scope',
        evidence: evA,
      },
      statementB: {
        quote: evB.matchedText ?? timelinePressure.matchedText,
        label: 'Urgent delivery expectation',
        evidence: evB,
      },
      affectedRequirementIds: Array.from(new Set(affected)),
      clarificationQuestion:
        'Since multi-module scope cannot realistically ship on that timeline, would you prefer a phased launch (e.g., core page/catalog first) or an adjusted target launch date?',
      needsReview: true,
    });
  }

  // Link affected requirement IDs bidirectionally
  for (const conflict of results) {
    for (const reqId of conflict.affectedRequirementIds) {
      const req = requirements.find((r) => r.id === reqId);
      if (req) {
        if (!req.linkedContradictionIds.includes(conflict.id)) {
          req.linkedContradictionIds.push(conflict.id);
        }
        if (req.reviewStatus === 'VERIFIED') {
          req.reviewStatus = 'NEEDS_REVIEW';
        }
      }
    }
  }

  return results;
}
