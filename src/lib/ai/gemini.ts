import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { AIExtractionPayloadSchema, type AIExtractionPayload } from '../schemas';
import type { PreAnalysisResult, ProjectDomain } from '../types';
import { buildExtractionPrompt, SYSTEM_INSTRUCTION } from './prompt';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_MAX_OUTPUT_TOKENS = 3072;
const GEMINI_TIMEOUT_MS = 25_000;

export function sanitizeUpstreamMessage(raw: string): string {
  return raw
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [REDACTED]')
    .slice(0, 180);
}

export type GeminiErrorCode =
  | 'MISSING_API_KEY'
  | 'RATE_LIMIT'
  | 'DAILY_LIMIT_REACHED'
  | 'TIMEOUT'
  | 'MALFORMED_AI_RESPONSE'
  | 'UPSTREAM_ERROR';

export class GeminiExtractionError extends Error {
  readonly code: GeminiErrorCode;
  readonly statusCode: number;
  readonly modelAttempted: string;

  constructor(
    code: GeminiErrorCode,
    message: string,
    statusCode: number,
    modelAttempted: string
  ) {
    super(message);
    this.name = 'GeminiExtractionError';
    this.code = code;
    this.statusCode = statusCode;
    this.modelAttempted = modelAttempted;
  }
}

export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export function getConfiguredMaxOutputTokens(): number {
  const raw = process.env.GEMINI_MAX_OUTPUT_TOKENS?.trim();
  if (!raw) return DEFAULT_MAX_OUTPUT_TOKENS;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 512) return DEFAULT_MAX_OUTPUT_TOKENS;
  return Math.min(parsed, 4096);
}

const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: ['projectSummary', 'requirements', 'contradictionsAndTensions'],
  properties: {
    projectSummary: {
      type: Type.STRING,
      description: 'One concise factual sentence summarizing only what the client stated.',
    },
    requirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'title',
          'category',
          'sourceQuote',
          'classification',
          'isExclusion',
          'temporalScope',
          'explanation',
          'ambiguityReason',
          'missingDecision',
          'priority',
          'confidenceIndicator',
          'clarificationQuestion',
        ],
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [
              'Deliverables',
              'Functionality',
              'Design',
              'Content',
              'Technical constraints',
              'Deadline',
              'Budget',
              'Responsibilities',
              'Acceptance criteria',
            ],
          },
          sourceQuote: { type: Type.STRING, nullable: true },
          classification: {
            type: Type.STRING,
            enum: ['CONFIRMED', 'UNCLEAR', 'MISSING'],
          },
          isExclusion: { type: Type.BOOLEAN },
          temporalScope: {
            type: Type.STRING,
            enum: ['IMMEDIATE', 'FUTURE', 'CONDITIONAL', 'EXCLUDED', 'UNSPECIFIED'],
          },
          explanation: { type: Type.STRING },
          ambiguityReason: { type: Type.STRING, nullable: true },
          missingDecision: { type: Type.STRING, nullable: true },
          priority: {
            type: Type.STRING,
            enum: ['HIGH', 'MEDIUM', 'LOW'],
          },
          confidenceIndicator: {
            type: Type.STRING,
            enum: ['HIGH', 'MEDIUM', 'LOW'],
          },
          clarificationQuestion: {
            type: Type.OBJECT,
            nullable: true,
            required: ['question', 'whyItMatters'],
            properties: {
              question: { type: Type.STRING },
              whyItMatters: { type: Type.STRING },
            },
          },
        },
      },
    },
    contradictionsAndTensions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'kind',
          'severity',
          'title',
          'explanation',
          'quoteA',
          'labelA',
          'quoteB',
          'labelB',
          'clarificationQuestion',
        ],
        properties: {
          id: { type: Type.STRING },
          kind: { type: Type.STRING, enum: ['CONTRADICTION', 'SCOPE_TENSION'] },
          severity: { type: Type.STRING, enum: ['HIGH', 'MEDIUM'] },
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          quoteA: { type: Type.STRING },
          labelA: { type: Type.STRING },
          quoteB: { type: Type.STRING },
          labelB: { type: Type.STRING },
          clarificationQuestion: { type: Type.STRING },
        },
      },
    },
  },
};

export function parseAndValidateAIResponse(
  rawText: string,
  modelUsed: string
): AIExtractionPayload {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    throw new GeminiExtractionError(
      'MALFORMED_AI_RESPONSE',
      'The analysis service is temporarily unavailable.',
      502,
      modelUsed
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new GeminiExtractionError(
      'MALFORMED_AI_RESPONSE',
      'The analysis service is temporarily unavailable.',
      502,
      modelUsed
    );
  }

  const validation = AIExtractionPayloadSchema.safeParse(parsedJson);
  if (!validation.success) {
    throw new GeminiExtractionError(
      'MALFORMED_AI_RESPONSE',
      'The analysis service is temporarily unavailable.',
      502,
      modelUsed
    );
  }

  return validation.data;
}

export interface GeminiExtractionResult {
  payload: AIExtractionPayload;
  modelUsed: string;
}

export async function extractRequirementsWithGemini(args: {
  domain: ProjectDomain;
  projectLabel: string;
  originalRequest: string;
  preAnalysis: PreAnalysisResult;
}): Promise<GeminiExtractionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = getConfiguredGeminiModel();
  const maxOutputTokens = getConfiguredMaxOutputTokens();

  if (!apiKey) {
    throw new GeminiExtractionError(
      'MISSING_API_KEY',
      'The analysis service is temporarily unavailable.',
      503,
      model
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildExtractionPrompt(args);

  const attemptModel = async (targetModel: string): Promise<GeminiExtractionResult> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
      const response = await ai.models.generateContent({
        model: targetModel,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.1,
          maxOutputTokens,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          abortSignal: controller.signal,
        },
      });

      const finishReason = response.candidates?.[0]?.finishReason;
      if (finishReason === 'MAX_TOKENS') {
        throw new GeminiExtractionError(
          'MALFORMED_AI_RESPONSE',
          'The analysis service is temporarily unavailable.',
          502,
          targetModel
        );
      }

      const rawText = response.text ?? '';
      const payload = parseAndValidateAIResponse(rawText, targetModel);
      return { payload, modelUsed: targetModel };
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    try {
      return await attemptModel(model);
    } catch (firstErr: unknown) {
      const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : String(firstErr).toLowerCase();
      if (
        model !== DEFAULT_GEMINI_MODEL &&
        (msg.includes('404') || msg.includes('not_found') || msg.includes('no longer available'))
      ) {
        return await attemptModel(DEFAULT_GEMINI_MODEL);
      }
      throw firstErr;
    }
  } catch (err: unknown) {
    if (err instanceof GeminiExtractionError) {
      throw err;
    }

    const message = err instanceof Error ? err.message : String(err);
    const lower = message.toLowerCase();

    if (
      (err instanceof Error && err.name === 'AbortError') ||
      lower.includes('abort') ||
      lower.includes('timeout')
    ) {
      throw new GeminiExtractionError(
        'TIMEOUT',
        'The analysis took too long. Please try again shortly.',
        504,
        model
      );
    }

    if (
      lower.includes('429') ||
      lower.includes('quota') ||
      lower.includes('rate limit') ||
      lower.includes('resource_exhausted')
    ) {
      throw new GeminiExtractionError(
        'RATE_LIMIT',
        'Too many requests. Please try again shortly.',
        429,
        model
      );
    }

    console.error('[BriefReady AI Error]', sanitizeUpstreamMessage(message));
    throw new GeminiExtractionError(
      'UPSTREAM_ERROR',
      'The analysis service is temporarily unavailable.',
      502,
      model
    );
  }
}
