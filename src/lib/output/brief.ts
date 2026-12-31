import type {
  BriefFactItem,
  BriefSection,
  ContradictionOrTension,
  ProjectBrief,
  ProjectDomain,
  VerifiedRequirement,
} from '../types';

function isCleanConfirmedFact(req: VerifiedRequirement): boolean {
  return (
    req.classification === 'CONFIRMED' &&
    !req.isExclusion &&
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
 * Generates the 10-section Project Brief strictly from verified client-stated facts:
 * 1. Project overview
 * 2. Objectives
 * 3. Confirmed deliverables
 * 4. Functional requirements
 * 5. Design requirements
 * 6. Constraints and exclusions
 * 7. Deadlines
 * 8. Responsibilities
 * 9. Acceptance criteria
 * 10. Pending decisions
 *
 * Never promotes Unclear, Missing, or unverified assumptions into Confirmed sections.
 * Leaves unresolved fields as "To be confirmed."
 */
export function buildProjectBrief(args: {
  projectLabel: string;
  domain: ProjectDomain;
  projectSummary: string;
  modelUsed: string;
  requirements: VerifiedRequirement[];
  contradictionsAndTensions: ContradictionOrTension[];
}): ProjectBrief {
  const { projectLabel, domain, projectSummary, modelUsed, requirements, contradictionsAndTensions } =
    args;

  const confirmedFacts = requirements.filter(isCleanConfirmedFact);
  const confirmedExclusions = requirements.filter(isCleanConfirmedExclusion);

  const pendingItems: BriefFactItem[] = [];
  for (const conflict of contradictionsAndTensions) {
    pendingItems.push({
      id: `pending-${conflict.id}`,
      text: `[${conflict.kind === 'CONTRADICTION' ? 'Contradiction' : 'Scope Tension'}] ${conflict.title} — ${conflict.clarificationQuestion}`,
      requirementId: conflict.affectedRequirementIds[0] ?? null,
      sourceQuote: `"${conflict.statementA.quote}" vs. "${conflict.statementB.quote}"`,
      evidenceMethod: conflict.statementA.evidence.method,
    });
  }

  for (const req of requirements) {
    if (req.classification === 'UNCLEAR' || req.classification === 'MISSING') {
      const label =
        req.classification === 'MISSING'
          ? 'Missing decision'
          : req.reviewStatus === 'POLARITY_ALERT'
            ? 'Negation review'
            : req.reviewStatus === 'FLAGGED_UNSUPPORTED'
              ? 'Unverified quote'
              : 'Needs clarification';
      pendingItems.push({
        id: `pending-${req.id}`,
        text: `[${label}] ${req.title}${req.ambiguityReason ? ` — ${req.ambiguityReason}` : req.missingDecision ? ` — ${req.missingDecision}` : ''}`,
        requirementId: req.id,
        sourceQuote: req.evidence.matchedText ?? null,
        evidenceMethod: req.evidence.method,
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
      title: '2. Objectives',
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
      subtitle: 'Concrete target dates or milestones only (vague urgency like "ASAP" stays pending).',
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
      key: 'pendingDecisions',
      title: '10. Pending decisions',
      subtitle: 'Unclear items, missing decisions, contradictions, and scope tensions awaiting client confirmation.',
      clientStatedFacts: pendingItems,
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
  ];

  return {
    projectLabel: projectLabel || `Untitled ${domain} Brief`,
    domain,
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
    `Domain: ${brief.domain}`,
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
