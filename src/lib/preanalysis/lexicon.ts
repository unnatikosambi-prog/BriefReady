import type { RequirementCategory } from '../types';

export interface VagueLexiconEntry {
  canonical: string;
  patterns: RegExp[];
  categoryHint: RequirementCategory;
  defaultReason: string;
  contextualAnchors: RegExp[];
}

export const VAGUE_TERM_LEXICON: VagueLexiconEntry[] = [
  {
    canonical: 'modern',
    patterns: [/\bmodern\b/gi],
    categoryHint: 'Design',
    defaultReason: '"modern" has no visual references, layout standard, or brand system.',
    contextualAnchors: [
      /\blike\s+[a-z0-9.-]+/i,
      /\breference(s)?\b/i,
      /\bfigma\b/i,
      /\bdesign\s+system\b/i,
      /\btailwind\b/i,
      /\bbrand\s+(colors|guidelines|kit)\b/i,
    ],
  },
  {
    canonical: 'simple',
    patterns: [/\bsimple(?:\s+sa)?\b/gi],
    categoryHint: 'Functionality',
    defaultReason: '"simple" does not specify exact pages, user flows, or feature boundaries.',
    contextualAnchors: [
      /\b\d+\s*-?\s*pages?\b/i,
      /\bstatic\b/i,
      /\bno\s+(backend|database|login|auth)\b/i,
      /\bonly\s+[a-z]+\s+and\s+[a-z]+/i,
      /\([^)]+,[^)]+\)/i,
    ],
  },
  {
    canonical: 'attractive',
    patterns: [/\battractive\b/gi, /\beye[-\s]?catching\b/gi, /\bbadiya\b/gi, /\bbadhiya\b/gi, /\bsundar\b/gi],
    categoryHint: 'Design',
    defaultReason: 'Subjective aesthetic expectation without visual examples, moodboard, or brand guidelines.',
    contextualAnchors: [/\breference\b/i, /\bmoodboard\b/i, /\bfigma\b/i, /\blike\s+[a-z0-9.-]+/i],
  },
  {
    canonical: 'user-friendly',
    patterns: [/\buser[-\s]?friendly\b/gi],
    categoryHint: 'Design',
    defaultReason: '"user-friendly" lacks target user personas, accessibility standards (e.g., WCAG), or UX criteria.',
    contextualAnchors: [/\bwcag\b/i, /\baccessibility\b/i, /\bpersona\b/i, /\busability\s+test/i],
  },
  {
    canonical: 'fast',
    patterns: [/\bfast\b/gi, /\bquickly\b/gi, /\bquick\b/gi],
    categoryHint: 'Technical constraints',
    defaultReason: 'Unclear whether "fast/quickly" refers to page load performance or an urgent delivery deadline.',
    contextualAnchors: [
      /\b\d+\s*(ms|s|sec|seconds)\b/i,
      /\blighthouse\b/i,
      /\b\d{2,3}\+?\s*(score|on\s+lighthouse)\b/i,
      /\bunder\s+\d+/i,
      /\bby\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4}-\d{2}-\d{2})/i,
    ],
  },
  {
    canonical: 'affordable',
    patterns: [/\baffordable\b/gi, /\bbudget[-\s]?friendly\b/gi, /\bcheap\b/gi, /\bsasta\b/gi, /\blow\s+budget\b/gi, /\btight\s+budget\b/gi, /\bbudget\s+tight\b/gi, /\bvery\s+small\s+budget\b/gi],
    categoryHint: 'Budget',
    defaultReason: 'Relative pricing expectation without an actual numeric budget range or cap.',
    contextualAnchors: [/[$₹€£]\s*\d+/, /\b\d+[kK]?\s*(inr|usd|rs|rupees|dollars)\b/i, /\bunder\s*[$₹]\s*\d+/i],
  },
  {
    canonical: 'professional',
    patterns: [/\bprofessional\b/gi],
    categoryHint: 'Design',
    defaultReason: '"professional" does not define tone, typography, visual style, or quality benchmarks.',
    contextualAnchors: [/\bbrand\s+(guide|guidelines|book)\b/i, /\breference\b/i],
  },
  {
    canonical: 'ASAP',
    patterns: [
      /\basap\b/gi,
      /\bas\s+soon\s+as\s+possible\b/gi,
      /\bas\s+early\s+as\s+possible\b/gi,
      /\bsoon\b/gi,
      /\burgent(?:ly)?\b/gi,
      /\bshortly\b/gi,
      /\bat\s+the\s+earliest\b/gi,
      /\bjaldi(?:\s+se)?\b/gi,
      /\bjldi\b/gi,
      /\bturant\b/gi,
    ],
    categoryHint: 'Deadline',
    defaultReason: 'Expresses urgency without providing a calendar launch date or milestone schedule.',
    contextualAnchors: [
      /\bby\s+\d{1,2}[/-]\d{1,2}/i,
      /\bby\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}/i,
      /\b\d{4}-\d{2}-\d{2}\b/,
    ],
  },
  {
    canonical: 'scalable',
    patterns: [/\bscalable\b/gi],
    categoryHint: 'Technical constraints',
    defaultReason: '"scalable" lacks expected traffic, user concurrency, data volume, or growth targets.',
    contextualAnchors: [/\b\d+[kKmM]?\s*(users|requests|rps|concurrent|visitors)\b/i, /\bmulti[-\s]?tenant\b/i],
  },
  {
    canonical: 'secure',
    patterns: [/\bsecure\b/gi, /\bsafe\b/gi],
    categoryHint: 'Technical constraints',
    defaultReason: '"secure" does not specify authentication standards, compliance, encryption, or permission rules.',
    contextualAnchors: [/\bhttps\b/i, /\boauth\b/i, /\b2fa\b/i, /\bjwt\b/i, /\brbac\b/i, /\bgdpr\b/i, /\bpci\b/i, /\bssl\b/i],
  },
  {
    canonical: 'easy to use',
    patterns: [/\beasy\s+to\s+use\b/gi, /\beasy-to-use\b/gi, /\bintuitive\b/gi],
    categoryHint: 'Design',
    defaultReason: 'Subjective usability phrase without defined user journeys, onboarding expectations, or test criteria.',
    contextualAnchors: [/\bonboarding\b/i, /\baccessibility\b/i, /\bwcag\b/i],
  },
  {
    canonical: 'clean',
    patterns: [/\bclean\b/gi, /\bnice\b/gi, /\bsleek\b/gi],
    categoryHint: 'Design',
    defaultReason: 'Subjective styling adjective without concrete visual references or layout specs.',
    contextualAnchors: [/\blike\s+[a-z0-9.-]+/i, /\bfigma\b/i, /\bminimalist\b.*\bpalette\b/i, /\b#\s*[0-9a-f]{6}\b/i],
  },
];

export const NEGATION_PATTERNS: Array<{ cue: string; regex: RegExp }> = [
  { cue: 'do not', regex: /\bdo\s+not\b/gi },
  { cue: "don't", regex: /\bdon['’]t\b/gi },
  { cue: 'does not', regex: /\bdoes\s+not\b/gi },
  { cue: "doesn't", regex: /\bdoesn['’]t\b/gi },
  { cue: 'not needed', regex: /\bnot\s+(?:needed|required|necessary)\b/gi },
  { cue: 'no need', regex: /\bno\s+need\b/gi },
  { cue: 'skip', regex: /\bskip\b/gi },
  { cue: 'exclude', regex: /\bexclud(?:e|ing|ed)\b/gi },
  { cue: 'without', regex: /\bwithout\b/gi },
  { cue: 'avoid', regex: /\bavoid\b/gi },
  { cue: 'no <feature>', regex: /\bno\s+(?=[a-z])/gi },
  { cue: 'nahi chahiye', regex: /\b(?:nahi|nhi|nahee)\s+(?:chahiye|chaiye|chahie|hona|lagana)\b/gi },
  { cue: 'nahi / mat', regex: /\b(?:nahi|nhi|mat)\b/gi },
];

export const CONDITIONAL_PATTERNS: Array<{
  cue: string;
  kind: 'CONDITIONAL' | 'FUTURE';
  regex: RegExp;
}> = [
  { cue: 'maybe', kind: 'CONDITIONAL', regex: /\bmaybe\b/gi },
  { cue: 'if possible', kind: 'CONDITIONAL', regex: /\bif\s+possible\b/gi },
  { cue: 'if needed', kind: 'CONDITIONAL', regex: /\bif\s+(?:needed|required|customers?\s+ask)\b/gi },
  { cue: 'if budget allows', kind: 'CONDITIONAL', regex: /\bif\s+budget\s+allows\b/gi },
  { cue: 'depending on', kind: 'CONDITIONAL', regex: /\bdepending\s+on\b/gi },
  { cue: 'optional', kind: 'CONDITIONAL', regex: /\boptional(?:ly)?\b/gi },
  { cue: 'shayad', kind: 'CONDITIONAL', regex: /\bshayad\b/gi },
  { cue: 'later', kind: 'FUTURE', regex: /\blater\b/gi },
  { cue: 'eventually', kind: 'FUTURE', regex: /\beventually\b/gi },
  { cue: 'phase 2 / v2', kind: 'FUTURE', regex: /\b(?:phase\s*2|v2|version\s*2|next\s+phase)\b/gi },
  { cue: 'future', kind: 'FUTURE', regex: /\b(?:for|in)\s+(?:the\s+)?future\b|\bfuture\s+(?:features|scope|phase)\b/gi },
  { cue: 'after launch', kind: 'FUTURE', regex: /\bafter\s+launch\b|\bdown\s+the\s+road\b/gi },
  { cue: 'baad me', kind: 'FUTURE', regex: /\bbaad\s*(?:me|mein)\b/gi },
  { cue: 'aage', kind: 'FUTURE', regex: /\baage\b/gi },
];

export const DELIVERABLE_PHRASES: Array<{ subject: string; regex: RegExp }> = [
  { subject: 'Website', regex: /\b(?:marketing\s+)?(?:web\s*site|site)\b/gi },
  { subject: 'Web Application', regex: /\bweb\s*app(?:lication)?\b/gi },
  { subject: 'Mobile Application', regex: /\b(?:mobile|android|ios)\s*app(?:lication)?\b/gi },
  { subject: 'E-commerce Platform', regex: /\be[-\s]?commerce(?:\s+platform)?\b/gi },
  { subject: 'Shopping Cart & Checkout', regex: /\b(?:shopping\s+cart|cart|checkout)\b/gi },
  { subject: 'Inventory / Product Management', regex: /\b(?:inventory|product\s+management|sku|stock)\b/gi },
  { subject: 'Shipping & Order Tracking', regex: /\b(?:shipping|delivery\s+charges?|order\s+(?:tracking|management))\b/gi },
  { subject: 'Landing Page', regex: /\blanding\s+pages?\b/gi },
  { subject: 'Homepage', regex: /\bhome\s*page\b/gi },
  { subject: 'Contact Form', regex: /\bcontact\s+forms?\b/gi },
  { subject: 'User Authentication / Login', regex: /\b(?:user\s+)?(?:login|auth(?:entication)?|accounts?|sign\s*up)\b/gi },
  { subject: 'Online Payments', regex: /\b(?:online\s+)?payments?(?:\s+functionality|\s+gateway)?\b|\bcheckout\b|\brazorpay\b|\bstripe\b/gi },
  { subject: 'Product Catalog / Menu', regex: /\b(?:product\s+catalog|menu(?:\s+showcase)?|product\s+list)\b/gi },
  { subject: 'Admin Dashboard', regex: /\b(?:admin\s+(?:panel|dashboard)|dashboard)\b/gi },
  { subject: 'Booking / Appointment', regex: /\bbooking(?:\s+system)?\b/gi },
  { subject: 'CMS / Blog', regex: /\bcms\b|\bblog\b/gi },
  { subject: 'UI/UX Prototype / Design', regex: /\b(?:ui(?:\/ux)?\s+design|prototype|wireframes?|figma)\b/gi },
  { subject: 'WhatsApp Integration', regex: /\bwhatsapp\s+(?:order\s+)?button\b/gi },
  { subject: 'Hosting / Deployment', regex: /\bhosting(?:\s+setup)?\b|\bvercel\b|\bdeployment\b/gi },
];

export const HINGLISH_LEXICON: Array<{
  pattern: RegExp;
  englishEquivalent: string;
  role: 'NEED' | 'NEGATION' | 'FUTURE' | 'URGENCY' | 'BUDGET' | 'QUALITY' | 'DOMAIN';
}> = [
  { pattern: /\b(?:chahiye|chaiye|chahie)\b/gi, englishEquivalent: 'need / want', role: 'NEED' },
  { pattern: /\b(?:banwana|banana|banao|bana\s+do|karwana|karwa\s+do)\b/gi, englishEquivalent: 'build / implement', role: 'NEED' },
  { pattern: /\bhona\s+chahiye\b/gi, englishEquivalent: 'must have / should be', role: 'NEED' },
  { pattern: /\b(?:nahi|nhi|nahee)\s+(?:chahiye|chaiye|chahie)\b/gi, englishEquivalent: 'do not need', role: 'NEGATION' },
  { pattern: /\babhi\s+(?:nahi|nhi)\b/gi, englishEquivalent: 'not right now', role: 'NEGATION' },
  { pattern: /\bbaad\s*(?:me|mein)\b/gi, englishEquivalent: 'later / phase 2', role: 'FUTURE' },
  { pattern: /\b(?:dekh\s+lenge|soch\s+lenge)\b/gi, englishEquivalent: 'will consider later', role: 'FUTURE' },
  { pattern: /\b(?:jaldi|jldi|turant)\b/gi, englishEquivalent: 'ASAP / quickly', role: 'URGENCY' },
  { pattern: /\b(?:\d+\s*din|\d+\s*hafte|\d+\s*mahine?)\b/gi, englishEquivalent: 'days / weeks / months', role: 'URGENCY' },
  { pattern: /\bsasta\b/gi, englishEquivalent: 'affordable / low budget', role: 'BUDGET' },
  { pattern: /\bbudget\s+tight\b|\bkam\s+budget\b/gi, englishEquivalent: 'tight / low budget', role: 'BUDGET' },
  { pattern: /\b(?:badiya|badhiya|accha|achha|sundar|mast)\b/gi, englishEquivalent: 'attractive / good', role: 'QUALITY' },
  { pattern: /\bsimple\s+sa\b/gi, englishEquivalent: 'simple / basic', role: 'QUALITY' },
  { pattern: /\bdukaan\b|\bdukan\b/gi, englishEquivalent: 'shop / store', role: 'DOMAIN' },
  { pattern: /\bhumein\b|\bmere\b|\bhamare\b/gi, englishEquivalent: 'we / our', role: 'DOMAIN' },
];

export const NUMBER_WORD_MAP: Record<string, number> = {
  ek: 1,
  one: 1,
  single: 1,
  do: 2,
  two: 2,
  couple: 2,
  teen: 3,
  three: 3,
  char: 4,
  four: 4,
  paanch: 5,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
};
