import { z } from 'zod';
import {
  CLASSIFICATIONS,
  PRIORITIES,
  PROJECT_DOMAINS,
  REQUIREMENT_CATEGORIES,
  TEMPORAL_SCOPES,
} from './types';

export const MAX_REQUEST_CHARS = 5000;

export const AnalyzeRequestSchema = z.object({
  projectLabel: z
    .string()
    .trim()
    .max(120, 'Project label must be 120 characters or fewer.')
    .optional()
    .default(''),
  domain: z.enum(PROJECT_DOMAINS),
  contextNote: z
    .string()
    .trim()
    .max(120, 'Context metadata must be 120 characters or fewer.')
    .optional()
    .default(''),
  requestText: z
    .string()
    .refine((value) => value.trim().length >= 5, {
      message: 'Please paste a client request (at least 5 non-whitespace characters).',
    })
    .refine((value) => value.length <= MAX_REQUEST_CHARS, {
      message: `Client request cannot exceed ${MAX_REQUEST_CHARS.toLocaleString()} characters.`,
    }),
});

export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;

/**
 * Normalizes loosely cased or formatted enum strings from an LLM before Zod validation,
 * without inventing new fields or substituting fake data.
 */
function normalizeRequirementCategory(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const cleaned = val.trim().toLowerCase();
  const map: Record<string, (typeof REQUIREMENT_CATEGORIES)[number]> = {
    deliverables: 'Deliverables',
    deliverable: 'Deliverables',
    functionality: 'Functionality',
    features: 'Functionality',
    feature: 'Functionality',
    design: 'Design',
    ui: 'Design',
    'ui/ux': 'Design',
    content: 'Content',
    'technical constraints': 'Technical constraints',
    technical: 'Technical constraints',
    constraints: 'Technical constraints',
    deadline: 'Deadline',
    deadlines: 'Deadline',
    timeline: 'Deadline',
    budget: 'Budget',
    cost: 'Budget',
    responsibilities: 'Responsibilities',
    responsibility: 'Responsibilities',
    'acceptance criteria': 'Acceptance criteria',
    acceptance: 'Acceptance criteria',
  };
  return map[cleaned] ?? val;
}

function normalizeUpperEnum(val: unknown): unknown {
  return typeof val === 'string' ? val.trim().toUpperCase() : val;
}

export const AIRequirementCandidateSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(160),
  category: z.preprocess(normalizeRequirementCategory, z.enum(REQUIREMENT_CATEGORIES)),
  sourceQuote: z.string().nullable(),
  classification: z.preprocess(normalizeUpperEnum, z.enum(CLASSIFICATIONS)),
  isExclusion: z.boolean().default(false),
  temporalScope: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().toUpperCase() : v),
    z.enum(TEMPORAL_SCOPES).default('UNSPECIFIED')
  ),
  explanation: z.string().trim().min(1),
  ambiguityReason: z.string().nullable().default(null),
  missingDecision: z.string().nullable().default(null),
  priority: z.preprocess(normalizeUpperEnum, z.enum(PRIORITIES)),
  confidenceIndicator: z.preprocess(
    normalizeUpperEnum,
    z.enum(['HIGH', 'MEDIUM', 'LOW']).default('MEDIUM')
  ),
  clarificationQuestion: z
    .object({
      question: z.string().trim().min(1),
      whyItMatters: z.string().trim().min(1),
    })
    .nullable()
    .default(null),
});

export const AIContradictionCandidateSchema = z.object({
  id: z.string().trim().min(1),
  kind: z.preprocess(normalizeUpperEnum, z.enum(['CONTRADICTION', 'SCOPE_TENSION'])),
  severity: z.preprocess(normalizeUpperEnum, z.enum(['HIGH', 'MEDIUM'])),
  title: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
  quoteA: z.string().trim().min(1),
  labelA: z.string().trim().min(1),
  quoteB: z.string().trim().min(1),
  labelB: z.string().trim().min(1),
  clarificationQuestion: z.string().trim().min(1),
});

export const AIExtractionPayloadSchema = z.object({
  projectSummary: z.string().trim().min(1).max(400),
  requirements: z.array(AIRequirementCandidateSchema).min(1).max(40),
  contradictionsAndTensions: z.array(AIContradictionCandidateSchema).max(15).default([]),
});

export type AIRequirementCandidate = z.infer<typeof AIRequirementCandidateSchema>;
export type AIContradictionCandidate = z.infer<typeof AIContradictionCandidateSchema>;
export type AIExtractionPayload = z.infer<typeof AIExtractionPayloadSchema>;
