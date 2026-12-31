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

function toFactItem(req: VerifiedRequirement): BriefFactItem {
  return {
    id: `fact-${req.id}`,
    text: req.title,
    requirementId: req.id,
    sourceQuote: req.evidence.matchedText ?? req.evidence.proposedQuote,
    evidenceMethod: req.evidence.method,
  };
}

/**
 * Generates the 10-section Project Brief strictly from verified client-stated facts.
 * Never promotes Unclear, Missing, or unverified assumptions into Confirmed sections.
 * Leaves unresolved sections as "To be confirmed."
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
    confirmedFacts.filter((r) => categories.includes(r.category)).map(toFactItem);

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

  const sections: BriefSection[] = [
    {
      key: 'projectOverview',
      title: '1. Project Overview',
      subtitle: 'High-level context derived strictly from verified request wording.',
      clientStatedFacts: overviewFacts,
      fallbackText:
        'To be confirmed. (Initial request did not establish enough verified scope for an overview.)',
      userNotes: '',
    },
    {
      key: 'confirmedObjectives',
      title: '2. Confirmed Objectives',
      subtitle: 'Explicit client goals verified against source wording.',
      clientStatedFacts: confirmedFacts
        .filter((r) => r.category === 'Deliverables' || r.category === 'Functionality')
        .slice(0, 3)
        .map(toFactItem),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'confirmedDeliverables',
      title: '3. Confirmed Deliverables',
      subtitle: 'Pages, apps, or tangible outputs explicitly stated and verified.',
      clientStatedFacts: byCategory(['Deliverables']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'confirmedFunctionality',
      title: '4. Confirmed Functionality',
      subtitle: 'Verified functional features (exclusions and vague items kept out).',
      clientStatedFacts: byCategory(['Functionality']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'constraints',
      title: '5. Constraints (Design, Content, Technical & Budget)',
      subtitle: 'Explicitly confirmed platform, tech stack, design, content, or budget bounds.',
      clientStatedFacts: byCategory(['Design', 'Content', 'Technical constraints', 'Budget']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'deadlineAndMilestones',
      title: '6. Deadline and Milestones',
      subtitle: 'Only concrete dates or agreed milestones (vague urgency like "ASAP" stays pending).',
      clientStatedFacts: byCategory(['Deadline']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'responsibilities',
      title: '7. Responsibilities',
      subtitle: 'Verified ownership of copy, assets, hosting, accounts, and approvals.',
      clientStatedFacts: byCategory(['Responsibilities']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'acceptanceCriteria',
      title: '8. Acceptance Criteria',
      subtitle: 'Measurable benchmarks or definition-of-done conditions.',
      clientStatedFacts: byCategory(['Acceptance criteria']),
      fallbackText: 'To be confirmed.',
      userNotes: '',
    },
    {
      key: 'pendingDecisions',
      title: '9. Pending Decisions',
      subtitle: 'Unclear items, missing decisions, contradictions, and scope tensions awaiting client reply.',
      clientStatedFacts: pendingItems,
      fallbackText: 'No pending decisions identified.',
      userNotes: '',
    },
    {
      key: 'explicitExclusions',
      title: '10. Explicit Exclusions',
      subtitle: 'Items the client explicitly excluded or asked to skip for now.',
      clientStatedFacts: confirmedExclusions.map(toFactItem),
      fallbackText: 'None explicitly excluded in the original request.',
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
      const quoteSuffix = fact.sourceQuote ? ` [Source: "${fact.sourceQuote}"]` : '';
      lines.push(`- ${fact.text}${quoteSuffix}`);
    }
  } else {
    lines.push(`Client-stated (verified): ${section.fallbackText}`);
  }

  if (section.userNotes.trim()) {
    lines.push('Freelancer notes / edits:');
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
        const quoteSuffix = fact.sourceQuote ? ` — _Source: "${fact.sourceQuote}"_` : '';
        lines.push(`- ${fact.text}${quoteSuffix}`);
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
