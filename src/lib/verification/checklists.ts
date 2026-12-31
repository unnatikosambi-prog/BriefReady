import type {
  ContradictionOrTension,
  DeliverablesChecklistItem,
  DomainChecklistItem,
  ProjectDomain,
  VerifiedRequirement,
} from '../types';

interface ChecklistTemplateEntry {
  area: string;
  description: string;
  matchPattern: RegExp;
}

const DOMAIN_CHECKLIST_TEMPLATES: Record<ProjectDomain, ChecklistTemplateEntry[]> = {
  Website: [
    {
      area: 'Pages and navigation',
      description: 'Exact page inventory, hierarchy, and top-level navigation links.',
      matchPattern: /\b(?:pages?|homepage|home\s+page|navigation|menu\s+showcase|about|pricing|sitemap)\b/i,
    },
    {
      area: 'Content & asset ownership',
      description: 'Who provides copywriting, photography, logos, and brand assets, and by when.',
      matchPattern: /\b(?:copy|content|logos?|photos?|images?|brand\s+assets|marketing\s+team\s+will\s+supply)\b/i,
    },
    {
      area: 'Forms & lead capture',
      description: 'Contact/inquiry fields, spam protection, validation, and email/webhook destination.',
      matchPattern: /\b(?:contact\s+form|form|lead|webhook|email\s+submission|inquiry)\b/i,
    },
    {
      area: 'Hosting',
      description: 'Where the website will be hosted and who owns/pays for the hosting account.',
      matchPattern: /\b(?:hosting|vercel|netlify|aws|server|deployment)\b/i,
    },
    {
      area: 'Domain & DNS',
      description: 'Custom domain ownership, registrar access, and DNS configuration responsibility.',
      matchPattern: /\b(?:domain|dns|ssl|custom\s+url)\b/i,
    },
    {
      area: 'Responsive requirements',
      description: 'Supported mobile/tablet/desktop breakpoints and browser targets.',
      matchPattern: /\b(?:responsive|mobile\s+performance|mobile[-\s]friendly|tablet|breakpoint|lighthouse\s+mobile)\b/i,
    },
    {
      area: 'Design references',
      description: 'Visual inspiration links, brand palette, typography, or layout benchmarks.',
      matchPattern: /\b(?:brand\s+colors|figma|design\s+reference|style\s+guide|visual\s+reference|like\s+[a-z0-9.-]+)\b/i,
    },
    {
      area: 'Acceptance criteria',
      description: 'Measurable definition of done (performance targets, SEO checks, browser QA).',
      matchPattern: /\b(?:lighthouse|90\+|acceptance|definition\s+of\s+done|score|speed\s+target)\b/i,
    },
  ],
  'E-commerce': [
    {
      area: 'Product management',
      description: 'Catalog structure, variants (size/weight/flavor), custom attributes, and admin catalog updates.',
      matchPattern: /\b(?:product\s+management|product\s+categories|catalog|menu|variants?|sku|products?)\b/i,
    },
    {
      area: 'Cart',
      description: 'Add/remove items, quantity controls, guest cart persistence, and promo/coupon support.',
      matchPattern: /\b(?:cart|shopping\s+cart|basket|bag|coupon|promo)\b/i,
    },
    {
      area: 'Checkout',
      description: 'Single-page or multi-step checkout, guest checkout vs account login, and customer address capture.',
      matchPattern: /\b(?:checkout|billing\s+address|delivery\s+address|guest\s+checkout)\b/i,
    },
    {
      area: 'Payment requirements',
      description: 'Payment methods (UPI, Stripe, Razorpay, Cash on Delivery) and tax/invoice rules.',
      matchPattern: /\b(?:payment|cod|cash\s+on\s+delivery|upi|stripe|razorpay|gateway|tax|gst)\b/i,
    },
    {
      area: 'Shipping',
      description: 'Delivery zones, flat/weight shipping rates, pickup options, and tracking updates.',
      matchPattern: /\b(?:shipping|delivery|zone|pincode|dispatch|live\s+delivery\s+tracking)\b/i,
    },
    {
      area: 'Inventory',
      description: 'Stock quantity tracking, out-of-stock handling, and low-stock alerts.',
      matchPattern: /\b(?:inventory|stock|availability|out\s+of\s+stock|sku\s+count)\b/i,
    },
    {
      area: 'Order management',
      description: 'Order status workflow, notifications, cancellations/refunds, and admin order view.',
      matchPattern: /\b(?:order\s+management|order\s+status|orders?|refund|invoice|notification)\b/i,
    },
  ],
  'Web Application': [
    {
      area: 'User roles',
      description: 'Distinct user personas/roles (e.g., Customer, Staff, Admin) and their capabilities.',
      matchPattern: /\b(?:user\s+roles?|admin|customer|staff|manager|roles)\b/i,
    },
    {
      area: 'Authentication',
      description: 'Sign-up/login method (email/password, OAuth, magic link), password reset, session rules.',
      matchPattern: /\b(?:login|auth(?:entication)?|sign\s*up|accounts?|oauth|sso)\b/i,
    },
    {
      area: 'Main workflows',
      description: 'Step-by-step core user journeys (catalog browsing, ordering, CRUD, notifications).',
      matchPattern: /\b(?:workflow|catalog|order|checkout|dashboard|search|filter|booking)\b/i,
    },
    {
      area: 'Data requirements',
      description: 'Entities stored, retention rules, import/export formats, and privacy obligations.',
      matchPattern: /\b(?:database|data|storage|schema|export|csv|records|inventory)\b/i,
    },
    {
      area: 'Permissions & access control',
      description: 'What each role can view, edit, approve, or delete.',
      matchPattern: /\b(?:permissions?|access\s+control|rbac|authorization)\b/i,
    },
    {
      area: 'Integrations',
      description: 'Third-party APIs (payments, email, webhooks, CRM, analytics) and sandbox credentials.',
      matchPattern: /\b(?:integration|razorpay|stripe|webhook|api|whatsapp|payment)\b/i,
    },
    {
      area: 'Deployment & environments',
      description: 'Production hosting, staging environment, CI/CD, and handover ownership.',
      matchPattern: /\b(?:hosting|deploy(?:ment)?|vercel|aws|staging|production|environment)\b/i,
    },
  ],
  'Mobile Application': [
    {
      area: 'Android / iOS platforms',
      description: 'Whether v1 targets Android only, iOS only, or cross-platform (React Native / Flutter).',
      matchPattern: /\b(?:android|ios|cross[-\s]?platform|react\s+native|flutter)\b/i,
    },
    {
      area: 'Device compatibility',
      description: 'Minimum OS versions, screen sizes, tablet support, and offline behavior.',
      matchPattern: /\b(?:device|os\s+version|compatibility|offline|tablet|low[-\s]?end\s+phones?)\b/i,
    },
    {
      area: 'Core screens',
      description: 'Complete list of app screens and navigation structure.',
      matchPattern: /\b(?:screens?|product\s+list|home\s+screen|cart|profile|whatsapp\s+order)\b/i,
    },
    {
      area: 'Device permissions',
      description: 'Required phone permissions (camera, location, push notifications, contacts, storage).',
      matchPattern: /\b(?:permissions?|camera|location|gps|notifications?|push)\b/i,
    },
    {
      area: 'Backend requirements',
      description: 'Server API, database, real-time sync, or admin portal needed to power the app.',
      matchPattern: /\b(?:backend|api|server|database|firebase|supabase|admin)\b/i,
    },
    {
      area: 'Distribution expectations',
      description: 'Google Play / Apple App Store developer accounts, APK vs store release, review timelines.',
      matchPattern: /\b(?:play\s+store|app\s+store|apk|publish|distribution|release)\b/i,
    },
  ],
  'UI/UX': [
    {
      area: 'Screens',
      description: 'Exact number and names of screens/views (desktop, mobile, responsive variants).',
      matchPattern: /\b(?:screens?|pages?|views?|wireframes?)\b/i,
    },
    {
      area: 'User flows',
      description: 'End-to-end journeys including edge states (empty, loading, error, confirmation).',
      matchPattern: /\b(?:user\s+flows?|flows?|journey|onboarding|empty\s+state)\b/i,
    },
    {
      area: 'Design system',
      description: 'Component library, typography scale, spacing tokens, and accessibility contrast targets.',
      matchPattern: /\b(?:design\s+system|component\s+library|tokens|typography|style\s+guide|wcag)\b/i,
    },
    {
      area: 'Brand assets',
      description: 'Existing logo files, color palette, illustrations, and real vs. placeholder copy.',
      matchPattern: /\b(?:brand\s+assets|logo|colors?|illustrations?|copy)\b/i,
    },
    {
      area: 'Prototype fidelity',
      description: 'Low-fidelity wireframes vs. high-fidelity clickable prototype and micro-interactions.',
      matchPattern: /\b(?:prototype|wireframes?|high[-\s]?fidelity|clickable|interactive|mockup)\b/i,
    },
    {
      area: 'Handoff requirements',
      description: 'Target tool and developer handoff specs (Figma component specs, exported SVGs, redlines).',
      matchPattern: /\b(?:figma|handoff|sketch|xd|export|assets?\s+handoff)\b/i,
    },
  ],
  Other: [
    {
      area: 'Deliverables & output format',
      description: 'Exact tangible outputs expected at project completion.',
      matchPattern: /\b(?:deliverables?|output|files?|repo|code|document)\b/i,
    },
    {
      area: 'Functional scope',
      description: 'Concrete behaviors, inputs, and outputs required in v1.',
      matchPattern: /\b(?:feature|function|workflow|capability|integration)\b/i,
    },
    {
      area: 'Technical constraints',
      description: 'Required tech stack, hosting, performance, or security standards.',
      matchPattern: /\b(?:stack|next\.js|vercel|hosting|security|performance)\b/i,
    },
    {
      area: 'Timeline & milestones',
      description: 'Target completion date and intermediate check-in milestones.',
      matchPattern: /\b\d{4}-\d{2}-\d{2}\b|\b(?:by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|weeks?|days?|deadline)\b/i,
    },
    {
      area: 'Responsibilities & ownership',
      description: 'Division of tasks between client and builder (content, accounts, approvals).',
      matchPattern: /\b(?:client|marketing\s+team|owner|responsibilit|your\s+team|supply)\b/i,
    },
    {
      area: 'Acceptance criteria',
      description: 'How completion and sign-off will be evaluated.',
      matchPattern: /\b(?:acceptance|sign[-\s]?off|criteria|test|lighthouse)\b/i,
    },
  ],
};

/**
 * Generates Improvement C: Domain-aware clarification checklists.
 * Strictly marks absent items as MISSING_DECISION / recommended clarification areas —
 * never presenting domain suggestions as client-confirmed deliverables.
 */
export function buildDomainChecklist(
  domain: ProjectDomain,
  requirements: VerifiedRequirement[],
  originalText: string
): DomainChecklistItem[] {
  const templates = DOMAIN_CHECKLIST_TEMPLATES[domain] ?? DOMAIN_CHECKLIST_TEMPLATES.Other;

  return templates.map((entry, idx) => {
    const matchingVerified = requirements.filter((req) => {
      const reqText = `${req.title} ${req.explanation} ${req.evidence.matchedText ?? ''}`;
      return entry.matchPattern.test(reqText);
    });

    const confirmedMatch = matchingVerified.find(
      (r) =>
        r.classification === 'CONFIRMED' &&
        !r.isExclusion &&
        r.evidence.verified &&
        r.reviewStatus !== 'POLARITY_ALERT' &&
        r.reviewStatus !== 'FLAGGED_UNSUPPORTED' &&
        r.linkedContradictionIds.length === 0
    );

    const exclusionMatch = matchingVerified.find(
      (r) => r.isExclusion && r.classification === 'CONFIRMED' && r.evidence.verified
    );

    const unclearMatch = matchingVerified.find((r) => r.classification === 'UNCLEAR');

    if (confirmedMatch) {
      return {
        id: `chk-${domain.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx + 1}`,
        domain,
        area: entry.area,
        description: entry.description,
        status: 'CONFIRMED_IN_REQUEST',
        isRecommendedClarification: false,
        supportingRequirementIds: [confirmedMatch.id],
        sourceQuote: confirmedMatch.evidence.matchedText ?? confirmedMatch.evidence.proposedQuote,
        userNote: '',
      };
    }

    if (exclusionMatch) {
      return {
        id: `chk-${domain.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx + 1}`,
        domain,
        area: entry.area,
        description: `${entry.description} (Client explicitly excluded this from current scope.)`,
        status: 'NOT_APPLICABLE',
        isRecommendedClarification: false,
        supportingRequirementIds: [exclusionMatch.id],
        sourceQuote: exclusionMatch.evidence.matchedText ?? exclusionMatch.evidence.proposedQuote,
        userNote: 'Explicitly excluded in client request.',
      };
    }

    if (unclearMatch) {
      return {
        id: `chk-${domain.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx + 1}`,
        domain,
        area: entry.area,
        description: entry.description,
        status: 'PARTIAL_OR_UNCLEAR',
        isRecommendedClarification: true,
        supportingRequirementIds: [unclearMatch.id],
        sourceQuote: unclearMatch.evidence.matchedText ?? unclearMatch.evidence.proposedQuote,
        userNote: '',
      };
    }

    // Fallback check against raw text only when a verified requirement didn't separate the sub-area
    // Still never mark CONFIRMED unless a verified CONFIRMED requirement actually covers it!
    const rawMention = entry.matchPattern.test(originalText);

    return {
      id: `chk-${domain.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx + 1}`,
      domain,
      area: entry.area,
      description: entry.description,
      status: rawMention ? 'PARTIAL_OR_UNCLEAR' : 'MISSING_DECISION',
      isRecommendedClarification: true,
      supportingRequirementIds: [],
      sourceQuote: null,
      userNote: '',
    };
  });
}

/**
 * Generates an actionable Deliverables Checklist (Part 12) strictly separating:
 * 1. Confirmed Deliverables (verified confirmed requirements only, never assumptions/recommendations)
 * 2. Pending Confirmations (unclear, conditional, future, missing, or contradicted scope)
 * 3. Optional Recommendations (domain-aware suggestions absent from the client's message)
 */
export function buildDeliverablesChecklist(
  domain: ProjectDomain,
  requirements: VerifiedRequirement[],
  contradictions: ContradictionOrTension[],
  domainChecklist: DomainChecklistItem[]
): DeliverablesChecklistItem[] {
  const items: DeliverablesChecklistItem[] = [];

  // 1. Confirmed deliverables (strictly evidence-verified immediate commitments)
  const confirmedDeliverableReqs = requirements.filter(
    (req) =>
      req.classification === 'CONFIRMED' &&
      !req.isExclusion &&
      req.temporalScope !== 'CONDITIONAL' &&
      req.temporalScope !== 'FUTURE' &&
      req.evidence.verified &&
      req.reviewStatus !== 'FLAGGED_UNSUPPORTED' &&
      req.reviewStatus !== 'POLARITY_ALERT' &&
      req.linkedContradictionIds.length === 0 &&
      (req.category === 'Deliverables' ||
        req.category === 'Functionality' ||
        req.category === 'Design' ||
        req.category === 'Technical constraints' ||
        req.category === 'Acceptance criteria')
  );

  for (const req of confirmedDeliverableReqs) {
    items.push({
      id: `deliv-conf-${req.id}`,
      group: 'CONFIRMED_DELIVERABLE',
      title: req.title,
      description: req.explanation,
      checked: false,
      sourceQuote: req.evidence.matchedText ?? req.evidence.proposedQuote,
      requirementId: req.id,
    });
  }

  // 2. Pending confirmations (contradictions, conditional/future items, unclear/missing requirements)
  for (const conflict of contradictions) {
    items.push({
      id: `deliv-pend-conflict-${conflict.id}`,
      group: 'PENDING_CONFIRMATION',
      title: `Resolve conflict: ${conflict.title}`,
      description: conflict.clarificationQuestion,
      checked: false,
      sourceQuote: `"${conflict.statementA.quote}" vs. "${conflict.statementB.quote}"`,
      requirementId: conflict.affectedRequirementIds[0] ?? null,
    });
  }

  const pendingReqs = requirements.filter(
    (req) =>
      req.classification === 'UNCLEAR' ||
      req.classification === 'MISSING' ||
      req.temporalScope === 'CONDITIONAL' ||
      req.temporalScope === 'FUTURE' ||
      req.reviewStatus === 'FLAGGED_UNSUPPORTED' ||
      req.reviewStatus === 'POLARITY_ALERT'
  );

  for (const req of pendingReqs) {
    if (
      req.linkedContradictionIds.length > 0 &&
      items.some((i) => i.requirementId === req.id && i.group === 'PENDING_CONFIRMATION')
    ) {
      continue;
    }
    const detail =
      req.ambiguityReason ??
      req.missingDecision ??
      (req.temporalScope === 'FUTURE'
        ? 'Deferred / Phase 2 mention — confirm whether excluded from v1.'
        : req.temporalScope === 'CONDITIONAL'
          ? 'Conditional requirement — confirm gating criteria before scoping.'
          : req.explanation);

    items.push({
      id: `deliv-pend-${req.id}`,
      group: 'PENDING_CONFIRMATION',
      title: req.title,
      description: detail,
      checked: false,
      sourceQuote: req.evidence.matchedText ?? null,
      requirementId: req.id,
    });
  }

  // 3. Optional domain recommendations (clearly separate from client commitments)
  const openDomainAreas = domainChecklist.filter(
    (c) => c.status === 'MISSING_DECISION' || c.status === 'PARTIAL_OR_UNCLEAR'
  );
  for (const area of openDomainAreas) {
    items.push({
      id: `deliv-opt-${area.id}`,
      group: 'OPTIONAL_RECOMMENDATION',
      title: `${domain} recommendation: ${area.area}`,
      description: `${area.description} (Recommended clarification — NOT a confirmed client deliverable.)`,
      checked: false,
      sourceQuote: area.sourceQuote,
      requirementId: area.supportingRequirementIds[0] ?? null,
    });
  }

  return items;
}
