import type { AIRequirementCandidate } from '../schemas';
import type {
  ClarificationQuestion,
  ContradictionOrTension,
  DomainChecklistItem,
  Priority,
  VerifiedRequirement,
} from '../types';

const PRIORITY_WEIGHT: Record<Priority, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const CATEGORY_DEFAULT_WHY: Record<string, string> = {
  Deliverables: 'Defines the exact pages, screens, or outputs included in agreed scope.',
  Functionality: 'Prevents guessing feature complexity, integrations, or backend effort.',
  Design: 'Aligns aesthetic expectations and brand assets before visual work starts.',
  Content: 'Clarifies who writes copy and supplies media so delivery is not blocked.',
  'Technical constraints': 'Determines hosting, tech stack, security, or performance benchmarks.',
  Deadline: 'Sets realistic milestone dates and launch commitments.',
  Budget: 'Aligns project scope and phasing with available budget.',
  Responsibilities: 'Prevents missed handoffs for accounts, domains, copy, or QA.',
  'Acceptance criteria': 'Establishes objective definition of done for final sign-off.',
};

export function deriveWhyItMattersForRequirement(req: VerifiedRequirement): string {
  if (req.reviewStatus === 'POLARITY_ALERT') {
    return 'Negated wording was detected around this feature; confirming exclusion prevents building unwanted scope or leaving it ambiguous.';
  }
  if (req.reviewStatus === 'FLAGGED_UNSUPPORTED') {
    return 'This extraction lacked verbatim source support, so it must be verified directly with the client rather than assumed.';
  }
  if (req.temporalScope === 'CONDITIONAL' || req.temporalScope === 'FUTURE') {
    return 'Separating conditional or Phase 2 requests from agreed v1 deliverables prevents uncompensated scope creep and delays.';
  }
  if (req.ambiguityReason) {
    return req.ambiguityReason;
  }
  return (
    CATEGORY_DEFAULT_WHY[req.category] ??
    'Resolves scope ambiguity before quoting, designing, or writing code.'
  );
}

function buildDefaultQuestionForRequirement(req: VerifiedRequirement): {
  question: string;
  whyItMatters: string;
} {
  if (req.reviewStatus === 'POLARITY_ALERT') {
    return {
      question: `Your message mentions "${req.evidence.matchedText ?? req.title}" with a negation — please confirm whether "${req.title}" is strictly excluded from v1.`,
      whyItMatters:
        'Negated wording was detected around this feature; confirming exclusion prevents building unwanted scope or leaving it ambiguous.',
    };
  }

  if (req.reviewStatus === 'FLAGGED_UNSUPPORTED') {
    return {
      question: `Could you confirm whether "${req.title}" is required in v1, as it was not clearly stated in the original message?`,
      whyItMatters:
        'The extraction lacked verbatim source support, so this must be confirmed rather than assumed.',
    };
  }

  if (req.temporalScope === 'CONDITIONAL' || req.temporalScope === 'FUTURE') {
    return {
      question: `Regarding "${req.title}" ("${req.evidence.matchedText ?? 'deferred mention'}"), should we leave it completely out of v1 or prepare an optional Phase 2 estimate separately?`,
      whyItMatters:
        'Separating v1 deliverables from optional future features prevents scope creep and delays.',
    };
  }

  if (req.vagueTermHits.length > 0) {
    return {
      question: `You mentioned "${req.vagueTermHits.join(', ')}" for ${req.title.toLowerCase()} — what specific references, benchmarks, or measurable criteria define success here?`,
      whyItMatters:
        req.ambiguityReason ??
        CATEGORY_DEFAULT_WHY[req.category] ??
        'Turns subjective phrasing into verifiable requirements.',
    };
  }

  if (req.classification === 'MISSING') {
    return {
      question:
        req.missingDecision && req.missingDecision.endsWith('?')
          ? req.missingDecision
          : `Could you clarify ${req.title.toLowerCase()} (${req.missingDecision ?? 'not specified in the initial request'})?`,
      whyItMatters:
        CATEGORY_DEFAULT_WHY[req.category] ??
        'Resolves an open project decision before work begins.',
    };
  }

  return {
    question: `Could you clarify the exact scope and acceptance expectations for "${req.title}"?`,
    whyItMatters:
      req.ambiguityReason ??
      CATEGORY_DEFAULT_WHY[req.category] ??
      'Clarifies ambiguous wording before implementation.',
  };
}

function normalizeQuestionText(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildPrioritisedQuestions(
  requirements: VerifiedRequirement[],
  aiCandidates: AIRequirementCandidate[],
  contradictionsAndTensions: ContradictionOrTension[],
  domainChecklist: DomainChecklistItem[]
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];
  const seenNormalized = new Set<string>();
  const candidateMap = new Map(aiCandidates.map((c) => [c.id, c]));

  const pushUnique = (item: ClarificationQuestion) => {
    const key = normalizeQuestionText(item.question);
    if (!key || seenNormalized.has(key)) return;
    seenNormalized.add(key);
    questions.push(item);
  };

  // 1. Contradictions and scope tensions always generate top-priority questions
  for (const conflict of contradictionsAndTensions) {
    const linkedReq =
      conflict.affectedRequirementIds.length > 0
        ? requirements.find((r) => r.id === conflict.affectedRequirementIds[0]) ?? null
        : null;

    pushUnique({
      id: `q-${questions.length + 1}`,
      question: conflict.clarificationQuestion,
      whyItMatters:
        conflict.kind === 'CONTRADICTION'
          ? `Resolves direct contradiction between "${conflict.statementA.quote}" and "${conflict.statementB.quote}".`
          : `Addresses delivery/budget feasibility tension (${conflict.title}).`,
      relatedRequirementId: linkedReq?.id ?? null,
      relatedRequirementTitle: linkedReq?.title ?? conflict.title,
      priority: 'HIGH',
      sourceOrigin: conflict.kind === 'CONTRADICTION' ? 'CONTRADICTION' : 'SCOPE_TENSION',
    });
  }

  // 2. Unclear, Missing, Flagged, or Polarity-alerted requirements
  for (const req of requirements) {
    const needsQuestion =
      req.classification === 'UNCLEAR' ||
      req.classification === 'MISSING' ||
      req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
      req.reviewStatus === 'POLARITY_ALERT' ||
      req.reviewStatus === 'NEEDS_REVIEW';

    if (!needsQuestion) continue;

    // Skip clean explicit exclusions unless there's a polarity alert or contradiction
    if (
      req.isExclusion &&
      req.classification === 'CONFIRMED' &&
      req.reviewStatus === 'VERIFIED' &&
      req.linkedContradictionIds.length === 0
    ) {
      continue;
    }

    const aiCand = candidateMap.get(req.id);
    const fallback = buildDefaultQuestionForRequirement(req);
    const useAiQuestion =
      aiCand?.clarificationQuestion &&
      req.reviewStatus !== 'POLARITY_ALERT' &&
      req.reviewStatus !== 'FLAGGED_UNSUPPORTED';

    const priority: Priority =
      req.reviewStatus === 'POLARITY_ALERT' ||
      req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
      req.linkedContradictionIds.length > 0
        ? 'HIGH'
        : req.priority;

    pushUnique({
      id: `q-${questions.length + 1}`,
      question: useAiQuestion ? aiCand.clarificationQuestion!.question : fallback.question,
      whyItMatters: useAiQuestion ? aiCand.clarificationQuestion!.whyItMatters : fallback.whyItMatters,
      relatedRequirementId: req.id,
      relatedRequirementTitle: req.title,
      priority,
      sourceOrigin: req.classification === 'MISSING' ? 'MISSING' : 'AMBIGUITY',
    });
  }

  // 3. Supplement with high-value missing domain checklist areas if not already covered
  for (const item of domainChecklist) {
    if (item.status !== 'MISSING_DECISION') continue;

    const alreadyCovered = questions.some(
      (q) =>
        q.question.toLowerCase().includes(item.area.toLowerCase()) ||
        q.relatedRequirementTitle.toLowerCase().includes(item.area.toLowerCase())
    );
    if (alreadyCovered) continue;

    const isHighChecklistArea =
      /hosting|domain|authentication|roles|platform|acceptance|pages|screens|content/i.test(
        item.area
      );

    pushUnique({
      id: `q-${questions.length + 1}`,
      question: `For ${item.area.toLowerCase()}, what are your expectations (${item.description.replace(/\.$/, '')})?`,
      whyItMatters: `Recommended ${item.domain} checklist area not settled in the initial request.`,
      relatedRequirementId: null,
      relatedRequirementTitle: `${item.domain} Checklist: ${item.area}`,
      priority: isHighChecklistArea ? 'MEDIUM' : 'LOW',
      sourceOrigin: 'DOMAIN_CHECKLIST',
    });
  }

  // Sort HIGH -> MEDIUM -> LOW, keeping deterministic tie-breaking, and cap at 12 concise client-ready questions
  questions.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
  return questions.slice(0, 12).map((q, idx) => ({ ...q, id: `q-${idx + 1}` }));
}
