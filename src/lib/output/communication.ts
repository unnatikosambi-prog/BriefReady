import type {
  ClientCommunicationDrafts,
  ContradictionOrTension,
  ClarificationQuestion,
  ProjectDomain,
  VerifiedRequirement,
} from '../types';

/**
 * Deterministically builds ready-to-send client communication drafts
 * (Option 1: Concise Chat / WhatsApp Message; Option 2: Professional Email)
 * grounded strictly in verified findings, explicit exclusions, and prioritised open questions.
 * Never invents requirements, never auto-sends, and never includes questions already settled.
 */
export function buildClientCommunications(args: {
  projectLabel: string;
  domain: ProjectDomain;
  requirements: VerifiedRequirement[];
  contradictionsAndTensions: ContradictionOrTension[];
  questions: ClarificationQuestion[];
}): ClientCommunicationDrafts {
  const {
    projectLabel,
    domain,
    requirements,
    contradictionsAndTensions,
    questions,
  } = args;

  const projectName = projectLabel?.trim() || `your ${domain} project`;

  const confirmedSummaryItems = requirements
    .filter(
      (r) =>
        r.classification === 'CONFIRMED' &&
        !r.isExclusion &&
        r.temporalScope !== 'FUTURE' &&
        r.temporalScope !== 'CONDITIONAL' &&
        r.evidence.verified &&
        r.linkedContradictionIds.length === 0
    )
    .slice(0, 4)
    .map((r) => r.title);

  const exclusionItems = requirements
    .filter((r) => r.isExclusion && r.evidence.verified)
    .slice(0, 3)
    .map((r) => r.title);

  const prioritizedQuestions =
    questions.length > 0
      ? questions.slice(0, 8)
      : contradictionsAndTensions.map((c, idx) => ({
          id: `comm-c-${idx + 1}`,
          question: c.clarificationQuestion,
          whyItMatters: c.explanation,
          relatedRequirementId: null,
          relatedRequirementTitle: c.title,
          priority: 'HIGH' as const,
          sourceOrigin: 'CONTRADICTION' as const,
        }));

  // Option 1: Concise WhatsApp / Messaging Draft
  const msgLines: string[] = [
    `Hi! Thanks for sharing the details for ${projectName}. I reviewed your message carefully so we stay aligned before starting.`,
  ];

  if (confirmedSummaryItems.length > 0) {
    msgLines.push(
      `What I noted as clear for v1: ${confirmedSummaryItems.join(', ')}.`
    );
  }
  if (exclusionItems.length > 0) {
    msgLines.push(`Noted as excluded for now: ${exclusionItems.join(', ')}.`);
  }

  if (prioritizedQuestions.length > 0) {
    msgLines.push('');
    msgLines.push('Before I finalise scope and timeline, could you clarify a few quick points?');
    prioritizedQuestions.forEach((q, idx) => {
      msgLines.push(`${idx + 1}. ${q.question}`);
    });
  } else {
    msgLines.push('');
    msgLines.push(
      'Everything stated looks clear — please let me know if there are any extra details or target dates you want to add.'
    );
  }

  msgLines.push('');
  msgLines.push('Once you share these details, I can send back a confirmed scope plan right away!');

  // Option 2: Professional Email Draft
  const emailSubject = `Quick clarifications before finalizing scope — ${projectName}`;
  const emailLines: string[] = [
    'Hi,',
    '',
    `Thank you for reaching out about ${projectName}. Before preparing the final scope, timeline, and build plan, I reviewed your request to separate what is clear from details that still need confirmation.`,
  ];

  if (confirmedSummaryItems.length > 0 || exclusionItems.length > 0) {
    emailLines.push('');
    emailLines.push('Summary of what is already noted:');
    for (const item of confirmedSummaryItems) {
      emailLines.push(`• Confirmed scope: ${item}`);
    }
    for (const excl of exclusionItems) {
      emailLines.push(`• Kept out of v1 scope (per your note): ${excl}`);
    }
  }

  const highQuestions = prioritizedQuestions.filter((q) => q.priority === 'HIGH');
  const otherQuestions = prioritizedQuestions.filter((q) => q.priority !== 'HIGH');

  if (prioritizedQuestions.length > 0) {
    emailLines.push('');
    emailLines.push('To ensure accurate planning without assumptions, could you confirm the following?');

    if (highQuestions.length > 0) {
      emailLines.push('');
      emailLines.push('Key Scope & Delivery Decisions:');
      highQuestions.forEach((q, idx) => {
        emailLines.push(`${idx + 1}. ${q.question}`);
      });
    }

    if (otherQuestions.length > 0) {
      emailLines.push('');
      emailLines.push('Additional Details for Implementation:');
      otherQuestions.forEach((q, idx) => {
        emailLines.push(`${highQuestions.length + idx + 1}. ${q.question}`);
      });
    }
  }

  emailLines.push('');
  emailLines.push(
    'Feel free to reply with brief bullet points or share any reference links/documents you already have. Looking forward to moving forward once these are aligned.'
  );
  emailLines.push('');
  emailLines.push('Best regards,');

  return {
    messageText: msgLines.join('\n'),
    emailSubject,
    emailBody: emailLines.join('\n'),
    generatedAt: new Date().toISOString(),
  };
}
