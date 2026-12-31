import { describe, expect, it } from 'vitest';
import { formatCompleteBriefAsMarkdown } from '@/lib/output/brief';
import { assembleVerifiedAnalysis } from '@/lib/pipeline';
import { runPreAnalysis } from '@/lib/preanalysis/engine';
import type { AIExtractionPayload } from '@/lib/schemas';
import type { ProjectDomain } from '@/lib/types';

function runScenario(
  originalRequest: string,
  domain: ProjectDomain,
  extraction: AIExtractionPayload,
  projectLabel = 'Test Scenario'
) {
  const preAnalysis = runPreAnalysis(originalRequest);
  return assembleVerifiedAnalysis({
    projectLabel,
    domain,
    originalRequest,
    preAnalysis,
    extraction,
    modelUsed: 'gemini-2.5-flash',
  });
}

describe('BriefReady 10+ Required Scenarios & Edge Cases', () => {
  it('Scenario 1: Clearly specified website request preserves verbatim wording and separates confirmed vs missing', () => {
    const text =
      'We need a 4-page B2B website (Home, Product, Pricing, Contact) built in Next.js and deployed on Vercel by 2027-02-15. Our marketing team will supply all copy and logos by Jan 20. Contact form must submit to our webhook. Site must score 90+ on Lighthouse mobile performance.';

    const result = runScenario(text, 'Website', {
      projectSummary: '4-page Next.js B2B website deployed on Vercel by 2027-02-15.',
      requirements: [
        {
          id: 'req-1',
          title: '4-page website (Home, Product, Pricing, Contact)',
          category: 'Deliverables',
          sourceQuote: '4-page B2B website (Home, Product, Pricing, Contact)',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Explicit 4-page sitemap specified.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Built in Next.js and deployed on Vercel',
          category: 'Technical constraints',
          sourceQuote: 'built in Next.js and deployed on Vercel',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Explicit stack and hosting provider.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-3',
          title: 'Launch deadline 2027-02-15',
          category: 'Deadline',
          sourceQuote: 'by 2027-02-15',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Concrete target launch date.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-4',
          title: 'Client marketing team supplies copy and logos',
          category: 'Responsibilities',
          sourceQuote: 'Our marketing team will supply all copy and logos by Jan 20',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Asset responsibility explicitly assigned.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-5',
          title: 'Score 90+ on Lighthouse mobile performance',
          category: 'Acceptance criteria',
          sourceQuote: 'score 90+ on Lighthouse mobile performance',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Measurable performance acceptance target.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-6',
          title: 'Budget range',
          category: 'Budget',
          sourceQuote: null,
          classification: 'MISSING',
          isExclusion: false,
          temporalScope: 'UNSPECIFIED',
          explanation: 'No budget figure mentioned.',
          ambiguityReason: null,
          missingDecision: 'Confirm approved project budget or fee range.',
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: {
            question: 'What budget range has been approved for this 4-page build?',
            whyItMatters: 'Aligns technical scope and QA effort before kickoff.',
          },
        },
      ],
      contradictionsAndTensions: [],
    });

    expect(result.originalRequest).toBe(text);
    expect(result.metrics.confirmedCount).toBe(5);
    expect(result.metrics.missingCount).toBe(1);
    expect(result.requirements.slice(0, 5).every((r) => r.evidence.method === 'EXACT')).toBe(true);
    expect(result.brief.sections.find((s) => s.key === 'confirmedDeliverables')?.clientStatedFacts.length).toBe(1);
    expect(result.brief.sections.find((s) => s.key === 'acceptanceCriteria')?.clientStatedFacts.length).toBe(1);
  });

  it('Scenario 2: Vague request with "modern", "simple", and "ASAP" blocks false Confirmed classifications', () => {
    const text = 'Build a modern, simple website for my consulting business and launch ASAP.';
    // Adversarial test: AI tries to mark "modern, simple website" and "ASAP" as CONFIRMED
    const result = runScenario(text, 'Website', {
      projectSummary: 'Consulting website requested with vague styling and urgency.',
      requirements: [
        {
          id: 'req-1',
          title: 'Modern and simple consulting website',
          category: 'Design',
          sourceQuote: 'modern, simple website',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Client requested modern and simple website.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Launch ASAP',
          category: 'Deadline',
          sourceQuote: 'launch ASAP',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Urgent launch requested.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    // Deterministic guardrails MUST downgrade both from CONFIRMED -> UNCLEAR!
    expect(result.metrics.confirmedCount).toBe(0);
    expect(result.metrics.unclearCount).toBe(2);
    expect(result.requirements[0].classificationOverridden).toBe(true);
    expect(result.requirements[1].classificationOverridden).toBe(true);
    expect(result.questions.length).toBeGreaterThanOrEqual(2);
    expect(
      result.brief.sections.find((s) => s.key === 'deadlineAndMilestones')?.clientStatedFacts
    ).toHaveLength(0);
  });

  it('Scenario 3: Request with missing pages and deadlines surfaces them in checklist and brief ("To be confirmed.")', () => {
    const text = 'I need an online booking site for my dental clinic with appointment reminders.';
    const result = runScenario(text, 'Website', {
      projectSummary: 'Dental clinic booking website with reminders.',
      requirements: [
        {
          id: 'req-1',
          title: 'Online appointment booking and reminders',
          category: 'Functionality',
          sourceQuote: 'online booking site for my dental clinic with appointment reminders',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Booking flow requested.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Required pages and navigation',
          category: 'Deliverables',
          sourceQuote: null,
          classification: 'MISSING',
          isExclusion: false,
          temporalScope: 'UNSPECIFIED',
          explanation: 'No page list or sitemap given.',
          ambiguityReason: null,
          missingDecision: 'Which pages (Home, Services, Dentists, Contact) are required?',
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-3',
          title: 'Target launch deadline',
          category: 'Deadline',
          sourceQuote: null,
          classification: 'MISSING',
          isExclusion: false,
          temporalScope: 'UNSPECIFIED',
          explanation: 'No launch date stated.',
          ambiguityReason: null,
          missingDecision: 'When must the website launch?',
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    const pagesChk = result.domainChecklist.find((c) => c.area === 'Pages and navigation');
    expect(pagesChk?.status).toBe('MISSING_DECISION');
    expect(pagesChk?.isRecommendedClarification).toBe(true);
    const md = formatCompleteBriefAsMarkdown(result.brief);
    expect(md).toContain('To be confirmed.');
  });

  it('Scenario 4: Explicit exclusions are NEVER confirmed as required features and catch polarity inversion', () => {
    const text = 'Build a menu showcase website. We do not need online payments at this stage.';
    // Adversarial test: AI mistakenly marks online payments as positive CONFIRMED without isExclusion!
    const result = runScenario(text, 'Website', {
      projectSummary: 'Menu showcase site.',
      requirements: [
        {
          id: 'req-1',
          title: 'Menu showcase website',
          category: 'Deliverables',
          sourceQuote: 'menu showcase website',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Menu showcase page.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Online payments',
          category: 'Functionality',
          sourceQuote: 'We do not need online payments at this stage',
          classification: 'CONFIRMED',
          isExclusion: false, // Mistakenly false!
          temporalScope: 'IMMEDIATE',
          explanation: 'Online payments mentioned.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    const paymentReq = result.requirements[1];
    expect(paymentReq.evidence.polarityConflict).toBe(true);
    expect(paymentReq.reviewStatus).toBe('POLARITY_ALERT');
    expect(paymentReq.isExclusion).toBe(true);
    expect(paymentReq.classification).toBe('UNCLEAR');
    // Must NEVER appear in Confirmed Functionality!
    const confirmedFunc = result.brief.sections.find((s) => s.key === 'confirmedFunctionality');
    expect(confirmedFunc?.clientStatedFacts).toHaveLength(0);

    // Now test clean AI exclusion recognition:
    const cleanResult = runScenario(text, 'Website', {
      projectSummary: 'Menu showcase site with payments excluded.',
      requirements: [
        {
          id: 'req-1',
          title: 'Menu showcase website',
          category: 'Deliverables',
          sourceQuote: 'menu showcase website',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Menu showcase site.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Online payments excluded for now',
          category: 'Functionality',
          sourceQuote: 'We do not need online payments at this stage',
          classification: 'CONFIRMED',
          isExclusion: true,
          temporalScope: 'EXCLUDED',
          explanation: 'Explicitly excluded in v1.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });
    expect(cleanResult.metrics.exclusionCount).toBe(1);
    const constraintsFacts = cleanResult.brief.sections.find(
      (s) => s.key === 'constraintsAndExclusions'
    )?.clientStatedFacts;
    expect(constraintsFacts).toHaveLength(1);
    expect(constraintsFacts?.[0].isExclusion).toBe(true);
    expect(
      cleanResult.brief.sections.find((s) => s.key === 'confirmedFunctionality')?.clientStatedFacts
    ).toHaveLength(0);
  });

  it('Scenario 5: Contradictory payment requirements and conflicting page counts are surfaced with both quotes', () => {
    const text =
      'Build a five-page website and include online payments. Wait, the homepage and two additional pages are sufficient, and we do not want any payment functionality.';
    const result = runScenario(text, 'Website', {
      projectSummary: 'Website with conflicting page counts and payment instructions.',
      requirements: [
        {
          id: 'req-1',
          title: 'Website pages',
          category: 'Deliverables',
          sourceQuote: 'five-page website',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Website pages.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Online payments',
          category: 'Functionality',
          sourceQuote: 'include online payments',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Payments.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    expect(result.metrics.contradictionCount).toBeGreaterThanOrEqual(2);
    const paymentConflict = result.contradictionsAndTensions.find(
      (c) => c.subtype === 'POLARITY_CONFLICT'
    );
    const pageConflict = result.contradictionsAndTensions.find(
      (c) => c.subtype === 'NUMERIC_CONFLICT'
    );
    expect(paymentConflict).toBeDefined();
    expect(paymentConflict?.statementA.quote).toContain('include online payments');
    expect(paymentConflict?.statementB.quote).toContain('do not want any payment functionality');
    expect(pageConflict).toBeDefined();
    expect(pageConflict?.title).toContain('5 vs. 3');
    // Affected requirements must NOT remain clean confirmed deliverables in the brief or checklist!
    expect(result.brief.sections.find((s) => s.key === 'confirmedFunctionality')?.clientStatedFacts).toHaveLength(0);
    expect(result.domainChecklist.find((c) => c.area === 'Pages and navigation')?.status).toBe('PARTIAL_OR_UNCLEAR');
    expect(result.questions.some((q) => q.priority === 'HIGH' && q.sourceOrigin === 'CONTRADICTION')).toBe(true);
  });

  it('Scenario 6: Conditional future functionality ("Maybe add user login later") cannot be confirmed for v1', () => {
    const text = 'Build a product showcase page. Maybe add user login later.';
    const result = runScenario(text, 'Web Application', {
      projectSummary: 'Product showcase with deferred login.',
      requirements: [
        {
          id: 'req-1',
          title: 'Product showcase page',
          category: 'Deliverables',
          sourceQuote: 'product showcase page',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Showcase page.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'User login',
          category: 'Functionality',
          sourceQuote: 'Maybe add user login later',
          classification: 'CONFIRMED', // Adversarial AI tries to confirm future feature
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Login.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    const loginReq = result.requirements[1];
    expect(loginReq.classification).toBe('UNCLEAR');
    expect(loginReq.classificationOverridden).toBe(true);
    expect(loginReq.temporalScope).toBe('FUTURE');
  });

  it('Scenario 7: Spelling mistakes are matched via TYPO_TOLERANT verification', () => {
    const text = 'Need an android app with contcat form and costumr feedback page.';
    const result = runScenario(text, 'Mobile Application', {
      projectSummary: 'Android app with contact form and customer feedback.',
      requirements: [
        {
          id: 'req-1',
          title: 'Contact form',
          category: 'Functionality',
          sourceQuote: 'contact form',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Contact form requested.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    expect(result.requirements[0].evidence.verified).toBe(true);
    expect(result.requirements[0].evidence.method).toBe('TYPO_TOLERANT');
    expect(result.requirements[0].evidence.matchedText).toBe('contcat form');
  });

  it('Scenario 8: Hinglish request triggers HINGLISH_AWARE matching and flags cross-lingual review', () => {
    const text =
      'Humein ek simple sa website banwana hai. Payment abhi nahi chahiye, baad me dekh lenge. 2 hafte me chahiye.';
    const result = runScenario(text, 'Website', {
      projectSummary: 'Simple website in 2 weeks without immediate payments.',
      requirements: [
        {
          id: 'req-1',
          title: 'Simple website build',
          category: 'Deliverables',
          sourceQuote: 'simple website build',
          classification: 'UNCLEAR',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Client wants a simple website.',
          ambiguityReason: '"simple sa" lacks page details.',
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'MEDIUM',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Online payment excluded initially',
          category: 'Functionality',
          sourceQuote: 'do not need payment right now',
          classification: 'CONFIRMED',
          isExclusion: true,
          temporalScope: 'EXCLUDED',
          explanation: 'Payment deferred.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'MEDIUM',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    expect(result.preAnalysis.summary.hinglishCount).toBeGreaterThanOrEqual(4);
    expect(result.requirements[1].evidence.method).toBe('HINGLISH_AWARE');
    expect(result.requirements[1].reviewStatus).toBe('NEEDS_REVIEW');
  });

  it('Scenario 9: Conflicting deadlines are surfaced deterministically', () => {
    const text =
      'We need the marketing website launched in 3 days. Please plan final delivery in 4 weeks.';
    const result = runScenario(text, 'Website', {
      projectSummary: 'Marketing website with conflicting launch expectations.',
      requirements: [
        {
          id: 'req-1',
          title: 'Launch timeline',
          category: 'Deadline',
          sourceQuote: 'launched in 3 days',
          classification: 'UNCLEAR',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Conflicting timeline.',
          ambiguityReason: 'Mentions 3 days and 4 weeks.',
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'MEDIUM',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    const timelineConflict = result.contradictionsAndTensions.find(
      (c) => c.subtype === 'TIMELINE_CONFLICT'
    );
    expect(timelineConflict).toBeDefined();
    expect(timelineConflict?.kind).toBe('CONTRADICTION');
  });

  it('Scenario 10: Minimal request with almost no meaningful project info produces zero fabricated confirmations', () => {
    const text = 'Make something good for my business.';
    // Adversarial AI hallucinates deliverables not in text!
    const result = runScenario(text, 'Website', {
      projectSummary: 'Vague business request.',
      requirements: [
        {
          id: 'req-1',
          title: '5-page responsive website with contact form',
          category: 'Deliverables',
          sourceQuote: '5-page responsive website with contact form',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Assumed website deliverable.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Goal and target audience',
          category: 'Deliverables',
          sourceQuote: null,
          classification: 'MISSING',
          isExclusion: false,
          temporalScope: 'UNSPECIFIED',
          explanation: 'No concrete output defined.',
          ambiguityReason: null,
          missingDecision: 'Define what product or website is needed.',
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    expect(result.metrics.confirmedCount).toBe(0);
    expect(result.requirements[0].evidence.method).toBe('NO_RELIABLE_MATCH');
    expect(result.requirements[0].reviewStatus).toBe('FLAGGED_UNSUPPORTED');
    expect(result.requirements[0].classification).toBe('UNCLEAR');
  });

  it('Scenario 11: Scope tension ("complete e-commerce platform with very small budget and deliver it tomorrow") is classified as SCOPE_TENSION, not logical CONTRADICTION', () => {
    const text =
      'Create a complete e-commerce platform similar to Amazon with a very small budget and deliver it tomorrow.';
    const result = runScenario(text, 'Web Application', {
      projectSummary: 'Amazon-like e-commerce platform requested with small budget and 1-day deadline.',
      requirements: [
        {
          id: 'req-1',
          title: 'Complete e-commerce platform similar to Amazon',
          category: 'Deliverables',
          sourceQuote: 'complete e-commerce platform similar to Amazon',
          classification: 'UNCLEAR',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Extremely broad platform scope.',
          ambiguityReason: 'Lacks exact catalog, vendor, payment, and order specs.',
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'MEDIUM',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    expect(result.metrics.scopeTensionCount).toBeGreaterThanOrEqual(2);
    expect(result.metrics.contradictionCount).toBe(0);
    expect(result.contradictionsAndTensions.every((c) => c.kind === 'SCOPE_TENSION')).toBe(true);
  });

  it('Scenario 12: Repeated analysis produces consistent verification, and brief user edits stay separated from client facts', () => {
    const text = 'Need a 3-page portfolio website (Home, Work, Contact) launched by 2027-03-01.';
    const extraction: AIExtractionPayload = {
      projectSummary: '3-page portfolio website launching 2027-03-01.',
      requirements: [
        {
          id: 'req-1',
          title: '3-page portfolio website (Home, Work, Contact)',
          category: 'Deliverables',
          sourceQuote: '3-page portfolio website (Home, Work, Contact)',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Page inventory provided.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Launch date 2027-03-01',
          category: 'Deadline',
          sourceQuote: 'by 2027-03-01',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Target launch date stated.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    };

    const runA = runScenario(text, 'Website', extraction, 'Portfolio Rebuild');
    const runB = runScenario(text, 'Website', extraction, 'Portfolio Rebuild');

    expect(runA.metrics).toEqual(runB.metrics);
    expect(runA.requirements).toEqual(runB.requirements);

    // Edit userNotes in brief without mutating verified clientStatedFacts
    const deliverables = runA.brief.sections.find((s) => s.key === 'confirmedDeliverables')!;
    deliverables.userNotes = 'Freelancer note: Confirm whether case studies use PDF or HTML.';
    const md = formatCompleteBriefAsMarkdown(runA.brief);
    expect(md).toContain('Client-stated (verified):');
    expect(md).toContain('3-page portfolio website (Home, Work, Contact)');
    expect(md).toContain('User edits / notes:');
    expect(md).toContain('Confirm whether case studies use PDF or HTML.');
  });

  it('Scenario 13: E-commerce domain generates domain-specific checklist, separates Deliverables Checklist groups, and isolates Conditional & Future brief sections', () => {
    const text =
      'We need an online e-commerce store with product catalog and shopping cart. Add live delivery tracking only if budget allows, and maybe loyalty rewards in Phase 2.';
    const result = runScenario(text, 'E-commerce', {
      projectSummary: 'E-commerce catalog and cart with conditional delivery tracking and Phase 2 rewards.',
      requirements: [
        {
          id: 'req-1',
          title: 'Product catalog and shopping cart',
          category: 'Functionality',
          sourceQuote: 'product catalog and shopping cart',
          classification: 'CONFIRMED',
          isExclusion: false,
          temporalScope: 'IMMEDIATE',
          explanation: 'Core product catalog and cart requested.',
          ambiguityReason: null,
          missingDecision: null,
          priority: 'HIGH',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-2',
          title: 'Live delivery tracking',
          category: 'Functionality',
          sourceQuote: 'Add live delivery tracking only if budget allows',
          classification: 'UNCLEAR',
          isExclusion: false,
          temporalScope: 'CONDITIONAL',
          explanation: 'Gated on budget constraints.',
          ambiguityReason: 'Depends on approved budget range.',
          missingDecision: null,
          priority: 'MEDIUM',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
        {
          id: 'req-3',
          title: 'Loyalty rewards program',
          category: 'Functionality',
          sourceQuote: 'maybe loyalty rewards in Phase 2',
          classification: 'UNCLEAR',
          isExclusion: false,
          temporalScope: 'FUTURE',
          explanation: 'Deferred to Phase 2.',
          ambiguityReason: 'Not part of v1 build.',
          missingDecision: null,
          priority: 'LOW',
          confidenceIndicator: 'HIGH',
          clarificationQuestion: null,
        },
      ],
      contradictionsAndTensions: [],
    });

    // All 7 Part 10 E-commerce areas must exist
    const areaNames = result.domainChecklist.map((d) => d.area);
    expect(areaNames).toContain('Product management');
    expect(areaNames).toContain('Cart');
    expect(areaNames).toContain('Checkout');
    expect(areaNames).toContain('Payment requirements');
    expect(areaNames).toContain('Shipping');
    expect(areaNames).toContain('Inventory');
    expect(areaNames).toContain('Order management');

    // Deliverables Checklist separates Confirmed, Pending, Optional Recommendations strictly
    const confirmedDeliv = result.deliverablesChecklist.filter(
      (i) => i.group === 'CONFIRMED_DELIVERABLE'
    );
    const pendingDeliv = result.deliverablesChecklist.filter(
      (i) => i.group === 'PENDING_CONFIRMATION'
    );
    const optionalDeliv = result.deliverablesChecklist.filter(
      (i) => i.group === 'OPTIONAL_RECOMMENDATION'
    );
    expect(confirmedDeliv).toHaveLength(1);
    expect(confirmedDeliv[0].title).toBe('Product catalog and shopping cart');
    expect(pendingDeliv.some((p) => p.title.includes('Live delivery tracking'))).toBe(true);
    expect(pendingDeliv.some((p) => p.title.includes('Loyalty rewards'))).toBe(true);
    expect(optionalDeliv.some((o) => o.title.includes('Inventory'))).toBe(true);
    expect(confirmedDeliv.some((c) => c.title.includes('recommendation'))).toBe(false);

    // Brief separates Conditional requirements and Future scope
    const condSection = result.brief.sections.find((s) => s.key === 'conditionalRequirements');
    const futureSection = result.brief.sections.find((s) => s.key === 'futureScope');
    expect(condSection?.clientStatedFacts[0].text).toContain('Live delivery tracking');
    expect(futureSection?.clientStatedFacts[0].text).toContain('Loyalty rewards program');
  });

  it('Scenario 14: Client Communication Assistant creates grounded Option 1 Message and Option 2 Email respecting exclusions', () => {
    const text =
      "Hi, I need a modern website for my bakery. Include our menu and a contact form. Don't include online payments for now.";
    const result = runScenario(
      text,
      'Website',
      {
        projectSummary: 'Bakery website with menu and contact form; payments excluded.',
        requirements: [
          {
            id: 'req-1',
            title: 'Bakery menu and contact form',
            category: 'Deliverables',
            sourceQuote: 'Include our menu and a contact form',
            classification: 'CONFIRMED',
            isExclusion: false,
            temporalScope: 'IMMEDIATE',
            explanation: 'Menu and contact form explicitly stated.',
            ambiguityReason: null,
            missingDecision: null,
            priority: 'HIGH',
            confidenceIndicator: 'HIGH',
            clarificationQuestion: null,
          },
          {
            id: 'req-2',
            title: 'Online payments excluded for v1',
            category: 'Functionality',
            sourceQuote: "Don't include online payments for now",
            classification: 'CONFIRMED',
            isExclusion: true,
            temporalScope: 'EXCLUDED',
            explanation: 'Online payments explicitly excluded.',
            ambiguityReason: null,
            missingDecision: null,
            priority: 'MEDIUM',
            confidenceIndicator: 'HIGH',
            clarificationQuestion: null,
          },
          {
            id: 'req-3',
            title: 'Target launch timeline',
            category: 'Deadline',
            sourceQuote: null,
            classification: 'MISSING',
            isExclusion: false,
            temporalScope: 'UNSPECIFIED',
            explanation: 'No date mentioned.',
            ambiguityReason: null,
            missingDecision: 'Confirm target launch date.',
            priority: 'HIGH',
            confidenceIndicator: 'HIGH',
            clarificationQuestion: {
              question: 'What target date are you aiming to launch the bakery website?',
              whyItMatters: 'Aligns sprint schedule before quoting.',
            },
          },
        ],
        contradictionsAndTensions: [],
      },
      'Golden Crumb Bakery'
    );

    expect(result.communicationDrafts.messageText).toContain('Golden Crumb Bakery');
    expect(result.communicationDrafts.messageText).toContain('Online payments excluded for v1');
    expect(result.communicationDrafts.messageText).toContain(
      'What target date are you aiming to launch the bakery website?'
    );
    expect(result.communicationDrafts.emailSubject).toContain('Golden Crumb Bakery');
    expect(result.communicationDrafts.emailBody).toContain('Key Scope & Delivery Decisions:');
    expect(result.communicationDrafts.emailBody).toContain('Kept out of v1 scope');
  });
});
