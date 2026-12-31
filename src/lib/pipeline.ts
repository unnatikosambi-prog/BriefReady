import { randomUUID } from 'node:crypto';
import {
  extractRequirementsWithGemini,
  type GeminiExtractionResult,
} from './ai/gemini';
import { buildProjectBrief } from './output/brief';
import { buildClientCommunications } from './output/communication';
import {
  buildPrioritisedQuestions,
  deriveWhyItMattersForRequirement,
} from './output/questions';
import { runPreAnalysis } from './preanalysis/engine';
import type { AIExtractionPayload } from './schemas';
import type { AnalysisResponse, PreAnalysisResult, ProjectDomain } from './types';
import {
  buildDeliverablesChecklist,
  buildDomainChecklist,
} from './verification/checklists';
import { verifyAndClassifyCandidate } from './verification/classification';
import { detectContradictionsAndTensions } from './verification/contradictions';

export type AIExtractorFn = (args: {
  domain: ProjectDomain;
  projectLabel: string;
  originalRequest: string;
  preAnalysis: PreAnalysisResult;
}) => Promise<GeminiExtractionResult>;

/**
 * Deterministic post-extraction pipeline:
 * 1. Verifies every proposed source quote against verbatim original text.
 * 2. Enforces 3-state, negation/polarity, conditional/future, and vague-term guardrails.
 * 3. Runs Improvement B (Contradiction & Scope-Tension review).
 * 4. Runs Improvement C (Domain-aware clarification checklist).
 * 5. Builds prioritised questions and the 10-section verifiable project brief.
 */
export function assembleVerifiedAnalysis(args: {
  projectLabel: string;
  domain: ProjectDomain;
  contextNote?: string;
  originalRequest: string;
  preAnalysis: PreAnalysisResult;
  extraction: AIExtractionPayload;
  modelUsed: string;
}): AnalysisResponse {
  const {
    projectLabel,
    domain,
    contextNote,
    originalRequest,
    preAnalysis,
    extraction,
    modelUsed,
  } = args;

  const rawRequirements = extraction.requirements.map((candidate, index) =>
    verifyAndClassifyCandidate(
      { ...candidate, id: candidate.id || `req-${index + 1}` },
      originalRequest,
      preAnalysis
    )
  );

  const contradictionsAndTensions = detectContradictionsAndTensions(
    originalRequest,
    preAnalysis,
    rawRequirements,
    extraction.contradictionsAndTensions
  );

  const candidateMap = new Map(extraction.requirements.map((c) => [c.id, c]));
  const requirements = rawRequirements.map((req) => ({
    ...req,
    whyItMatters:
      candidateMap.get(req.id)?.clarificationQuestion?.whyItMatters ??
      deriveWhyItMattersForRequirement(req),
  }));

  const domainChecklist = buildDomainChecklist(domain, requirements, originalRequest);

  const deliverablesChecklist = buildDeliverablesChecklist(
    domain,
    requirements,
    contradictionsAndTensions,
    domainChecklist
  );

  const questions = buildPrioritisedQuestions(
    requirements,
    extraction.requirements,
    contradictionsAndTensions,
    domainChecklist
  );

  const brief = buildProjectBrief({
    projectLabel,
    domain,
    contextNote,
    projectSummary: extraction.projectSummary,
    modelUsed,
    requirements,
    contradictionsAndTensions,
    questions,
  });

  const communicationDrafts = buildClientCommunications({
    projectLabel: projectLabel || `Untitled ${domain} Brief`,
    domain,
    requirements,
    contradictionsAndTensions,
    questions,
  });

  const confirmedCount = requirements.filter(
    (r) => r.classification === 'CONFIRMED' && !r.isExclusion
  ).length;
  const exclusionCount = requirements.filter((r) => r.isExclusion).length;
  const unclearCount = requirements.filter((r) => r.classification === 'UNCLEAR').length;
  const missingCount = requirements.filter((r) => r.classification === 'MISSING').length;
  const flaggedUnsupportedCount = requirements.filter(
    (r) => r.reviewStatus === 'FLAGGED_UNSUPPORTED' || r.reviewStatus === 'POLARITY_ALERT'
  ).length;
  const contradictionCount = contradictionsAndTensions.filter(
    (c) => c.kind === 'CONTRADICTION'
  ).length;
  const scopeTensionCount = contradictionsAndTensions.filter(
    (c) => c.kind === 'SCOPE_TENSION'
  ).length;

  return {
    analysisId: randomUUID(),
    analyzedAt: new Date().toISOString(),
    projectLabel: projectLabel || `Untitled ${domain} Brief`,
    domain,
    contextNote: contextNote?.trim() || undefined,
    originalRequest,
    projectSummary: extraction.projectSummary,
    modelUsed,
    preAnalysis,
    requirements,
    contradictionsAndTensions,
    domainChecklist,
    deliverablesChecklist,
    questions,
    brief,
    communicationDrafts,
    metrics: {
      totalFindings: requirements.length,
      confirmedCount,
      exclusionCount,
      unclearCount,
      missingCount,
      flaggedUnsupportedCount,
      contradictionCount,
      scopeTensionCount,
      questionCount: questions.length,
    },
  };
}

export async function analyzeClientRequest(
  input: {
    projectLabel: string;
    domain: ProjectDomain;
    contextNote?: string;
    requestText: string;
  },
  extractor: AIExtractorFn = extractRequirementsWithGemini
): Promise<AnalysisResponse> {
  const preAnalysis = runPreAnalysis(input.requestText);
  const { payload, modelUsed } = await extractor({
    domain: input.domain,
    projectLabel: input.projectLabel,
    originalRequest: input.requestText,
    preAnalysis,
  });

  return assembleVerifiedAnalysis({
    projectLabel: input.projectLabel,
    domain: input.domain,
    contextNote: input.contextNote,
    originalRequest: input.requestText,
    preAnalysis,
    extraction: payload,
    modelUsed,
  });
}
