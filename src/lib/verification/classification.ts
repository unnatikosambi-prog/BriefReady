import type { AIRequirementCandidate } from '../schemas';
import type {
  Classification,
  PreAnalysisResult,
  ReviewStatus,
  TemporalScope,
  VerifiedRequirement,
} from '../types';
import { hasNegationNearSpan, verifyEvidenceQuote } from './evidence';

function spansOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function titleOrExplanationSignalsExclusion(candidate: AIRequirementCandidate): boolean {
  const combined = `${candidate.title} ${candidate.explanation}`.toLowerCase();
  return /\b(?:exclud|not\s+(?:needed|required|included|wanted)|skip|no\s+[a-z]+|omitted|out\s+of\s+scope|deferred)\b/.test(
    combined
  );
}

function titleSignalsConditionalOrFuture(candidate: AIRequirementCandidate): boolean {
  const combined = `${candidate.title} ${candidate.explanation}`.toLowerCase();
  return /\b(?:maybe|later|phase\s*2|v2|future|if\s+needed|optional|deferred)\b/.test(combined);
}

/**
 * Applies deterministic verification and classification guardrails to an AI requirement candidate.
 * Prevents hallucinated confirmations, catches negation inversion, guards conditional/future items,
 * and flags unclarified vague terms.
 */
export function verifyAndClassifyCandidate(
  candidate: AIRequirementCandidate,
  originalText: string,
  preAnalysis: PreAnalysisResult
): VerifiedRequirement {
  const isMissingClaim = candidate.classification === 'MISSING';
  const evidence = verifyEvidenceQuote(originalText, candidate.sourceQuote, isMissingClaim);

  let classification: Classification = candidate.classification;
  let isExclusion = candidate.isExclusion;
  let temporalScope: TemporalScope = candidate.temporalScope;
  let classificationOverridden = false;
  let overrideReason: string | null = null;
  let reviewStatus: ReviewStatus = 'VERIFIED';
  let ambiguityReason = candidate.ambiguityReason;
  const vagueTermHits: string[] = [];

  // 1. Missing items cannot carry fabricated source confirmations
  if (classification === 'MISSING') {
    return {
      id: candidate.id,
      title: candidate.title,
      category: candidate.category,
      proposedClassification: candidate.classification,
      classification: 'MISSING',
      classificationOverridden: false,
      overrideReason: null,
      isExclusion: false,
      temporalScope: 'UNSPECIFIED',
      priority: candidate.priority,
      explanation: candidate.explanation,
      ambiguityReason: candidate.ambiguityReason,
      missingDecision:
        candidate.missingDecision ?? 'Important project decision not specified in the original request.',
      confidenceIndicator: candidate.confidenceIndicator,
      reviewStatus: 'VERIFIED',
      evidence,
      vagueTermHits: [],
      linkedContradictionIds: [],
    };
  }

  // 2. Evidence check: No reliable match -> CANNOT be Confirmed
  if (!evidence.verified || evidence.startIndex === null || evidence.endIndex === null) {
    if (classification === 'CONFIRMED') {
      classification = 'UNCLEAR';
      classificationOverridden = true;
      overrideReason =
        'Blocked from Confirmed: proposed source quotation could not be reliably matched in the verbatim request.';
    }
    reviewStatus = 'FLAGGED_UNSUPPORTED';
    ambiguityReason =
      ambiguityReason ??
      'AI proposed a requirement without verifiable wording in the original client message.';

    return {
      id: candidate.id,
      title: candidate.title,
      category: candidate.category,
      proposedClassification: candidate.classification,
      classification,
      classificationOverridden,
      overrideReason,
      isExclusion,
      temporalScope,
      priority: candidate.priority,
      explanation: candidate.explanation,
      ambiguityReason,
      missingDecision: candidate.missingDecision,
      confidenceIndicator: 'LOW',
      reviewStatus,
      evidence,
      vagueTermHits: [],
      linkedContradictionIds: [],
    };
  }

  const spanStart = evidence.startIndex;
  const spanEnd = evidence.endIndex;

  // 3. Polarity & Negation Guardrail
  const negationCheck = hasNegationNearSpan(originalText, spanStart, spanEnd);
  const candidateRecognizedExclusion = isExclusion || titleOrExplanationSignalsExclusion(candidate);

  if (negationCheck.hasNegation) {
    if (!candidateRecognizedExclusion) {
      // LLM inverted a negation into a positive feature!
      evidence.polarityConflict = true;
      evidence.reviewRequired = true;
      evidence.notes.push(
        `Polarity alert: negation cue (${negationCheck.cueFound}) found near matched source text, but requirement was not marked as an exclusion.`
      );
      isExclusion = true;
      temporalScope = 'EXCLUDED';
      classification = 'UNCLEAR';
      classificationOverridden = true;
      overrideReason =
        'Negation detected near matched source text — downgraded for review so an excluded feature is never confirmed as required scope.';
      reviewStatus = 'POLARITY_ALERT';
      ambiguityReason =
        ambiguityReason ?? 'Client text contains a negation around this feature; confirm exclusion.';
    } else {
      isExclusion = true;
      if (temporalScope === 'UNSPECIFIED' || temporalScope === 'IMMEDIATE') {
        temporalScope = 'EXCLUDED';
      }
    }
  } else if (isExclusion) {
    temporalScope = 'EXCLUDED';
  }

  // 4. Conditional & Future-Phase Guardrail
  const overlappingConditionals = preAnalysis.conditionals.filter((c) =>
    spansOverlap(spanStart, spanEnd, c.startIndex, c.endIndex)
  );
  const hasFutureSignal =
    overlappingConditionals.some((c) => c.kind === 'FUTURE') ||
    /\b(?:later|phase\s*2|v2|future|baad\s*me|aage)\b/i.test(
      `${candidate.title} ${candidate.explanation}`
    );
  const isConditionalOrFuture =
    temporalScope === 'CONDITIONAL' ||
    temporalScope === 'FUTURE' ||
    overlappingConditionals.length > 0 ||
    titleSignalsConditionalOrFuture(candidate);

  if (isConditionalOrFuture && !isExclusion) {
    if (temporalScope === 'IMMEDIATE' || temporalScope === 'UNSPECIFIED') {
      temporalScope = hasFutureSignal ? 'FUTURE' : 'CONDITIONAL';
    }
    if (classification === 'CONFIRMED') {
      classification = 'UNCLEAR';
      classificationOverridden = true;
      overrideReason =
        'Conditional or future-phase wording ("maybe / later / phase 2") cannot be confirmed as an immediate deliverable.';
      reviewStatus = 'NEEDS_REVIEW';
      ambiguityReason =
        ambiguityReason ?? 'Deferred or conditional request — confirm whether this belongs in v1 or later.';
    }
  }

  // 5. Vague-term Guardrail (context-aware: only flag uncontextualized vague expressions)
  for (const vt of preAnalysis.vagueTerms) {
    if (spansOverlap(spanStart, spanEnd, vt.startIndex, vt.endIndex) && !vt.contextualized) {
      vagueTermHits.push(vt.matchedText);
    }
  }

  if (vagueTermHits.length > 0 && !isExclusion && classification === 'CONFIRMED') {
    classification = 'UNCLEAR';
    classificationOverridden = true;
    overrideReason = `Contains unclarified vague expression (${vagueTermHits.join(', ')}) — cannot be confirmed without measurable criteria.`;
    reviewStatus = 'NEEDS_REVIEW';
    ambiguityReason =
      ambiguityReason ??
      `Ambiguous wording (${vagueTermHits.join(', ')}) lacks specific references, metrics, or dates.`;
  }

  // 6. Weak / uncertain fuzzy or Hinglish matches require visible human review
  if (
    reviewStatus === 'VERIFIED' &&
    (evidence.reviewRequired ||
      evidence.method === 'TYPO_TOLERANT' ||
      evidence.method === 'HINGLISH_AWARE')
  ) {
    if (classification === 'CONFIRMED' && evidence.similarity < 0.80) {
      classification = 'UNCLEAR';
      classificationOverridden = true;
      overrideReason = `Low-confidence fuzzy/cross-lingual match (${Math.round(
        evidence.similarity * 100
      )}%) — downgraded until human review confirms exact client intent.`;
    }
    reviewStatus = 'NEEDS_REVIEW';
  }

  return {
    id: candidate.id,
    title: candidate.title,
    category: candidate.category,
    proposedClassification: candidate.classification,
    classification,
    classificationOverridden,
    overrideReason,
    isExclusion,
    temporalScope,
    priority: candidate.priority,
    explanation: candidate.explanation,
    ambiguityReason,
    missingDecision: candidate.missingDecision,
    confidenceIndicator:
      reviewStatus === 'POLARITY_ALERT'
        ? 'LOW'
        : reviewStatus === 'NEEDS_REVIEW' && candidate.confidenceIndicator === 'HIGH'
          ? 'MEDIUM'
          : candidate.confidenceIndicator,
    reviewStatus,
    evidence,
    vagueTermHits,
    linkedContradictionIds: [],
  };
}
