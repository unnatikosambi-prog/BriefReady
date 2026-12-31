import type {
  BriefFactItem,
  BriefSection,
  ClarificationQuestion,
  ContradictionOrTension,
  ProjectBrief,
  ProjectDomain,
  VerifiedRequirement,
} from '../types';

function isCleanConfirmedFact(req: VerifiedRequirement): boolean {
  return (
    req.classification === 'CONFIRMED' &&
    !req.isExclusion &&
    req.temporalScope !== 'CONDITIONAL' &&
    req.temporalScope !== 'FUTURE' &&
    req.evidence.verified &&
    req.reviewStatus !== 'FLAGGED_UNSUPPORTED' &&
    req.reviewStatus !== 'POLARITY_ALERT' &&
    req.linkedContradictionIds.length === 0
  );
}

function isCleanConfirmedExclusion(req: VerifiedRequirement): boolean {
  return (
    req.isExclusion &&
    req.classification === 'CONFIRMED' &&
    req.evidence.verified &&
    req.reviewStatus !== 'FLAGGED_UNSUPPORTED' &&
    req.reviewStatus !== 'POLARITY_ALERT'
  );
}

function toFactItem(req: VerifiedRequirement, isExclusion = false): BriefFactItem {
  return {
    id: `fact-${req.id}`,
    text: req.title,
    requirementId: req.id,
    sourceQuote: req.evidence.matchedText ?? req.evidence.proposedQuote,
    evidenceMethod: req.evidence.method,
    isExclusion,
  };
}

/**
 * Generates a structured Project Brief strictly from verified client-stated facts.
 * Explicitly separates:
 * - Project overview & objective
 * - Confirmed deliverables, functional, design, constraints & exclusions, deadlines, responsibilities, acceptance criteria
 * - Unclear requirements
 * - Missing decisions
 * - Pending client confirmations
 *
 * Unresolved sections always default to "To be confirmed."
 */
export function buildProjectBrief(args: {
  projectLabel: string;
  domain: ProjectDomain;
  contextNote?: string;
  projectSummary: string;
  modelUsed: string;
  requirements: VerifiedRequirement[];
  contradictionsAndTensions: ContradictionOrTension[];
  questions?: ClarificationQuestion[];
}): ProjectBrief {
  const {
    projectLabel,
    domain,
    contextNote,
    projectSummary,
    modelUsed,
    requirements,
    contradictionsAndTensions,
    questions = [],
  } = args;

  const confirmedFacts = requirements.filter(isCleanConfirmedFact);
  const confirmedExclusions = requirements.filter(isCleanConfirmedExclusion);

  const conditionalItems: BriefFactItem[] = requirements
    .filter((r) => r.temporalScope === 'CONDITIONAL' && !r.isExclusion)
    .map((req) => ({
      id: `cond-${req.id}`,
      text: `${req.title}${req.ambiguityReason ? ` — ${req.ambiguityReason}` : ''}`,
      requirementId: req.id,
      sourceQuote: req.evidence.matchedText ?? null,
      evidenceMethod: req.evidence.method,
    }));

  const futureItems: BriefFactItem[] = requirements
    .filter((r) => r.temporalScope === 'FUTURE' && !r.isExclusion)
    .map((req) => ({
      id: `future-${req.id}`,
      text: `${req.title}${req.ambiguityReason ? ` — ${req.ambiguityReason}` : ''}`,
      requirementId: req.id,
      sourceQuote: req.evidence.matchedText ?? null,
      evidenceMethod: req.evidence.method,
    }));

  const unclearItems: BriefFactItem[] = requirements
    .filter((r) => r.classification === 'UNCLEAR')
    .map((req) => ({
      id: `unclear-${req.id}`,
      text: `${req.title}${req.ambiguityReason ? ` — ${req.ambiguityReason}` : ''}`,
      requirementId: req.id,
      sourceQuote: req.evidence.matchedText ?? null,
      evidenceMethod: req.evidence.method,
    }));

  const missingItems: BriefFactItem[] = requirements
    .filter((r) => r.classification === 'MISSING')
    .map((req) => ({
      id: `missing-${req.id}`,
      text: `${req.title}${req.missingDecision ? ` — ${req.missingDecision}` : ''}`,
      requirementId: req.id,
      sourceQuote: null,
      evidenceMethod: req.evidence.method,
    }));

  const pendingConfirmations: BriefFactItem[] = [];
  for (const conflict of contradictionsAndTensions) {
    pendingConfirmations.push({
      id: `pending-${conflict.id}`,
      text: `[${conflict.kind === 'CONTRADICTION' ? 'Contradiction' : 'Scope Tension'}] ${conflict.title} — ${conflict.clarificationQuestion}`,
      requirementId: conflict.affectedRequirementIds[0] ?? null,
      sourceQuote: `"${conflict.statementA.quote}" vs. "${conflict.statementB.quote}"`,
      evidenceMethod: conflict.statementA.evidence.method,
    });
  }

  for (const q of questions.filter((item) => item.priority === 'HIGH')) {
    const alreadyCovered = pendingConfirmations.some((p) =>
      p.text.toLowerCase().includes(q.question.toLowerCase().slice(0, 28))
    );
    if (!alreadyCovered) {
      pendingConfirmations.push({
        id: `confirm-${q.id}`,
        text: `[${q.priority}] ${q.question}`,
        requirementId: q.relatedRequirementId,
        sourceQuote: null,
        evidenceMethod: null,
      });
    }
  }

  const byCategory = (categories: string[]) =>
    confirmedFacts.filter((r) => categories.includes(r.category)).map((r) => toFactItem(r));

  const overviewFacts: BriefFactItem[] = [];
  if (confirmedFacts.length > 0 || confirmedExclusions.length > 0) {
    overviewFacts.push({
      id: 'overview-summary',
      text: `${projectLabel || `${domain} Request`} — ${projectSummary}`,
      requirementId: null,
      sourceQuote: null,
      evidenceMethod: null,
    });
  }

  const constraintFacts = byCategory(['Technical constraints', 'Budget']);
  const exclusionFacts = confirmedExclusions.map((r) => toFactItem(r, true));

  const sections: BriefSection[] = [
    {
      key: 'projectOverview',
      title: '1. Project overview',
      subtitle: 'Context grounded strictly in verified client-stated scope.',
      clientStatedFacts: overviewFacts,
      fallbackText:
        'To be confirmed. (Initial request did not establish enough verified scope for an overview.)',
      userNotes: '',
    },
    {
      key: 'confirmedObjectives',
      title: '2. Project objective',
      subtitle: 'Explicit client goals verified against source wording.',
      clientStatedFacts: confirmedFacts
        .filter((r) => r.category === 'Deliverables' || r.category === 'Functionality')
        .slice(0, 3)
        .map((r) => toFactItem(r)),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'confirmedDeliverables',
      title: '3. Confirmed deliverables',
      subtitle: 'Pages, screens, or tangible outputs explicitly requested and verified.',
      clientStatedFacts: byCategory(['Deliverables']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'confirmedFunctionality',
      title: '4. Functional requirements',
      subtitle: 'Verified functional features (excluded, vague, and future items kept out).',
      clientStatedFacts: byCategory(['Functionality']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'designRequirements',
      title: '5. Design requirements',
      subtitle: 'Verified aesthetic references, brand assets, UX, or content specifications.',
      clientStatedFacts: byCategory(['Design', 'Content']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'constraintsAndExclusions',
      title: '6. Constraints and exclusions',
      subtitle: 'Verified technical/budget constraints and items explicitly excluded from scope.',
      clientStatedFacts: [...constraintFacts, ...exclusionFacts],
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'deadlineAndMilestones',
      title: '7. Deadlines',
      subtitle: 'Concrete target dates or milestones only (vague urgency like "ASAP" stays unclear).',
      clientStatedFacts: byCategory(['Deadline']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'responsibilities',
      title: '8. Responsibilities',
      subtitle: 'Verified ownership of copy, media assets, accounts, hosting, or approvals.',
      clientStatedFacts: byCategory(['Responsibilities']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'acceptanceCriteria',
      title: '9. Acceptance criteria',
      subtitle: 'Measurable quality benchmarks or definition-of-done conditions.',
      clientStatedFacts: byCategory(['Acceptance criteria']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'conditionalRequirements',
      title: '10. Conditional requirements',
      subtitle: 'Gated features dependent on budget, approvals, or external criteria (not guaranteed).',
      clientStatedFacts: conditionalItems,
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'futureScope',
      title: '11. Future scope',
      subtitle: 'Phase 2 or deferred requests kept separate from immediate v1 deliverables.',
      clientStatedFacts: futureItems,
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'unclearRequirements',
      title: '12. Unclear requirements',
      subtitle: 'Mentioned phrases that remain vague, conditional, or flagged for review.',
      clientStatedFacts: unclearItems,
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'missingDecisions',
      title: '13. Missing decisions',
      subtitle: 'Important scope decisions absent from the initial client message.',
      clientStatedFacts: missingItems,
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'pendingDecisions',
      title: '14. Pending client confirmations',
      subtitle: 'High-impact contradictions, scope tensions, and sign-off decisions awaiting reply.',
      clientStatedFacts: pendingConfirmations,
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
  ];

  return {
    projectLabel: projectLabel || `Untitled ${domain} Brief`,
    domain,
    contextNote: contextNote?.trim() || undefined,
    generatedAt: new Date().toISOString(),
    modelUsed,
    sections,
  };
}

export function formatBriefSectionAsText(section: BriefSection): string {
  const lines: string[] = [section.title];
  if (section.clientStatedFacts.length > 0) {
    lines.push('Client-stated (verified):');
    for (const fact of section.clientStatedFacts) {
      const prefix = fact.isExclusion ? '[Excluded] ' : '';
      const quoteSuffix = fact.sourceQuote ? ` [Source: "${fact.sourceQuote}"]` : '';
      lines.push(`- ${prefix}${fact.text}${quoteSuffix}`);
    }
  } else {
    lines.push(`Client-stated (verified): ${section.fallbackText}`);
  }

  if (section.userNotes.trim()) {
    lines.push('User notes / edits:');
    lines.push(section.userNotes.trim());
  }

  return lines.join('\n');
}

export function formatCompleteBriefAsMarkdown(brief: ProjectBrief): string {
  const header = [
    `# Project Brief: ${brief.projectLabel}`,
    `Domain: ${brief.domain}${brief.contextNote ? ` | Context: ${brief.contextNote}` : ''}`,
    `Generated: ${new Date(brief.generatedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`,
    `Extraction model: ${brief.modelUsed} (verified deterministically by BriefReady)`,
    '',
    '---',
    '',
  ];

  const body = brief.sections.map((section) => {
    const lines: string[] = [`## ${section.title}`];
    if (section.clientStatedFacts.length > 0) {
      lines.push('**Client-stated (verified):**');
      for (const fact of section.clientStatedFacts) {
        const prefix = fact.isExclusion ? '**[Excluded]** ' : '';
        const quoteSuffix = fact.sourceQuote ? ` — _Source: "${fact.sourceQuote}"_` : '';
        lines.push(`- ${prefix}${fact.text}${quoteSuffix}`);
      }
    } else {
      lines.push(`**Client-stated (verified):** ${section.fallbackText}`);
    }
    if (section.userNotes.trim()) {
      lines.push('');
      lines.push('**User edits / notes:**');
      lines.push(section.userNotes.trim());
    }
    lines.push('');
    return lines.join('\n');
  });

  return [...header, ...body].join('\n');
}
