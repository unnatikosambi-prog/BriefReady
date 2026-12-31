export const PROJECT_DOMAINS = [
  'Website',
  'E-commerce',
  'Web Application',
  'Mobile Application',
  'UI/UX',
  'Other',
] as const;

export type ProjectDomain = (typeof PROJECT_DOMAINS)[number];

export const REQUIREMENT_CATEGORIES = [
  'Deliverables',
  'Functionality',
  'Design',
  'Content',
  'Technical constraints',
  'Deadline',
  'Budget',
  'Responsibilities',
  'Acceptance criteria',
] as const;

export type RequirementCategory = (typeof REQUIREMENT_CATEGORIES)[number];

export const CLASSIFICATIONS = ['CONFIRMED', 'UNCLEAR', 'MISSING'] as const;
export type Classification = (typeof CLASSIFICATIONS)[number];

export const TEMPORAL_SCOPES = [
  'IMMEDIATE',
  'FUTURE',
  'CONDITIONAL',
  'EXCLUDED',
  'UNSPECIFIED',
] as const;
export type TemporalScope = (typeof TEMPORAL_SCOPES)[number];

export const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const EVIDENCE_METHODS = [
  'EXACT',
  'NORMALISED',
  'TYPO_TOLERANT',
  'HINGLISH_AWARE',
  'NO_RELIABLE_MATCH',
  'NOT_APPLICABLE',
] as const;
export type EvidenceMethod = (typeof EVIDENCE_METHODS)[number];

export const REVIEW_STATUSES = [
  'VERIFIED',
  'NEEDS_REVIEW',
  'FLAGGED_UNSUPPORTED',
  'POLARITY_ALERT',
  'USER_APPROVED',
  'USER_EDITED',
] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface VagueTermSignal {
  id: string;
  term: string;
  canonical: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  contextualized: boolean;
  contextNote: string;
  categoryHint: RequirementCategory;
}

export interface DateDeadlineSignal {
  id: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  kind: 'EXPLICIT_DATE' | 'RELATIVE_DEADLINE' | 'VAGUE_URGENCY';
  normalizedDaysEstimate: number | null;
}

export interface NumberQuantitySignal {
  id: string;
  matchedText: string;
  value: number;
  unit: string | null;
  startIndex: number;
  endIndex: number;
  contextSnippet: string;
}

export interface DeliverableSignal {
  id: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  inferredSubject: string;
}

export interface NegationSignal {
  id: string;
  cue: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  scopeSnippet: string;
}

export interface ConditionalSignal {
  id: string;
  cue: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  kind: 'CONDITIONAL' | 'FUTURE';
  scopeSnippet: string;
}

export interface ScopeRestrictionSignal {
  id: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  kind: 'BUDGET_CAP' | 'TIMELINE_PRESSURE' | 'EXPLICIT_LIMIT';
}

export interface HinglishSignal {
  id: string;
  matchedText: string;
  englishEquivalent: string;
  startIndex: number;
  endIndex: number;
  role: 'NEED' | 'NEGATION' | 'FUTURE' | 'URGENCY' | 'BUDGET' | 'QUALITY' | 'DOMAIN';
}

export interface PreAnalysisResult {
  originalText: string;
  characterCount: number;
  wordCount: number;
  vagueTerms: VagueTermSignal[];
  datesAndDeadlines: DateDeadlineSignal[];
  numbersAndQuantities: NumberQuantitySignal[];
  deliverablePhrases: DeliverableSignal[];
  negations: NegationSignal[];
  conditionals: ConditionalSignal[];
  scopeRestrictions: ScopeRestrictionSignal[];
  hinglishExpressions: HinglishSignal[];
  summary: {
    unclarifiedVagueCount: number;
    contextualizedVagueCount: number;
    negationCount: number;
    conditionalOrFutureCount: number;
    hinglishCount: number;
    hasExplicitDeadline: boolean;
    hasBudgetMention: boolean;
  };
}

export interface MatchedTokenDetail {
  sourceToken: string;
  queryToken: string;
  matchType: 'exact' | 'typo' | 'hinglish';
}

export interface EvidenceMatchResult {
  proposedQuote: string | null;
  method: EvidenceMethod;
  verified: boolean;
  similarity: number;
  matchedText: string | null;
  startIndex: number | null;
  endIndex: number | null;
  polarityConflict: boolean;
  reviewRequired: boolean;
  notes: string[];
  matchedTokens: MatchedTokenDetail[];
}

export interface VerifiedRequirement {
  id: string;
  title: string;
  category: RequirementCategory;
  proposedClassification: Classification;
  classification: Classification;
  classificationOverridden: boolean;
  overrideReason: string | null;
  isExclusion: boolean;
  temporalScope: TemporalScope;
  priority: Priority;
  explanation: string;
  ambiguityReason: string | null;
  missingDecision: string | null;
  confidenceIndicator: 'HIGH' | 'MEDIUM' | 'LOW';
  reviewStatus: ReviewStatus;
  evidence: EvidenceMatchResult;
  vagueTermHits: string[];
  linkedContradictionIds: string[];
  whyItMatters?: string;
}

export interface ConflictStatement {
  quote: string;
  label: string;
  evidence: EvidenceMatchResult;
}

export interface ContradictionOrTension {
  id: string;
  kind: 'CONTRADICTION' | 'SCOPE_TENSION';
  severity: 'HIGH' | 'MEDIUM';
  subtype:
    | 'POLARITY_CONFLICT'
    | 'NUMERIC_CONFLICT'
    | 'TIMELINE_CONFLICT'
    | 'BUDGET_SCOPE_TENSION'
    | 'TIMELINE_SCOPE_TENSION';
  title: string;
  explanation: string;
  statementA: ConflictStatement;
  statementB: ConflictStatement;
  affectedRequirementIds: string[];
  clarificationQuestion: string;
  needsReview: boolean;
}

export interface DomainChecklistItem {
  id: string;
  domain: ProjectDomain;
  area: string;
  description: string;
  status: 'CONFIRMED_IN_REQUEST' | 'PARTIAL_OR_UNCLEAR' | 'MISSING_DECISION' | 'NOT_APPLICABLE';
  isRecommendedClarification: boolean;
  supportingRequirementIds: string[];
  sourceQuote: string | null;
  userNote: string;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  whyItMatters: string;
  relatedRequirementId: string | null;
  relatedRequirementTitle: string;
  priority: Priority;
  sourceOrigin: 'AMBIGUITY' | 'MISSING' | 'CONTRADICTION' | 'SCOPE_TENSION' | 'DOMAIN_CHECKLIST';
}

export type DeliverableGroup =
  | 'CONFIRMED_DELIVERABLE'
  | 'PENDING_CONFIRMATION'
  | 'OPTIONAL_RECOMMENDATION';

export interface DeliverablesChecklistItem {
  id: string;
  group: DeliverableGroup;
  title: string;
  description: string;
  checked: boolean;
  sourceQuote: string | null;
  requirementId: string | null;
  isExclusion?: boolean;
}

export interface ClientCommunicationDrafts {
  messageText: string;
  emailSubject: string;
  emailBody: string;
  generatedAt: string;
}

export type BriefSectionKey =
  | 'projectOverview'
  | 'confirmedObjectives'
  | 'confirmedDeliverables'
  | 'confirmedFunctionality'
  | 'designRequirements'
  | 'constraintsAndExclusions'
  | 'deadlineAndMilestones'
  | 'responsibilities'
  | 'acceptanceCriteria'
  | 'conditionalRequirements'
  | 'futureScope'
  | 'unclearRequirements'
  | 'missingDecisions'
  | 'pendingDecisions';

export interface BriefFactItem {
  id: string;
  text: string;
  requirementId: string | null;
  sourceQuote: string | null;
  evidenceMethod: EvidenceMethod | null;
  isExclusion?: boolean;
}

export interface BriefSection {
  key: BriefSectionKey;
  title: string;
  subtitle: string;
  clientStatedFacts: BriefFactItem[];
  fallbackText: string;
  userNotes: string;
}

export interface ProjectBrief {
  projectLabel: string;
  domain: ProjectDomain;
  contextNote?: string;
  generatedAt: string;
  modelUsed: string;
  sections: BriefSection[];
}

export interface AnalysisResponse {
  analysisId: string;
  analyzedAt: string;
  projectLabel: string;
  domain: ProjectDomain;
  contextNote?: string;
  originalRequest: string;
  projectSummary: string;
  modelUsed: string;
  preAnalysis: PreAnalysisResult;
  requirements: VerifiedRequirement[];
  contradictionsAndTensions: ContradictionOrTension[];
  domainChecklist: DomainChecklistItem[];
  deliverablesChecklist: DeliverablesChecklistItem[];
  questions: ClarificationQuestion[];
  brief: ProjectBrief;
  communicationDrafts: ClientCommunicationDrafts;
  metrics: {
    totalFindings: number;
    confirmedCount: number;
    exclusionCount: number;
    unclearCount: number;
    missingCount: number;
    flaggedUnsupportedCount: number;
    contradictionCount: number;
    scopeTensionCount: number;
    questionCount: number;
  };
}
