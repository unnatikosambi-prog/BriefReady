import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { AIExtractionPayloadSchema, type AIExtractionPayload } from '../schemas';
import type { PreAnalysisResult, ProjectDomain } from '../types';
import { buildExtractionPrompt, SYSTEM_INSTRUCTION } from './prompt';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 25_000;

function sanitizeUpstreamMessage(raw: string): string {
  return raw
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_API_KEY]')
    .slice(0, 240);
}

export type GeminiErrorCode =
  | 'MISSING_API_KEY'
  | 'RATE_LIMIT'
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
      'AI model returned an empty response. Please retry analysis.',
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
      'AI model returned invalid JSON that failed structured parsing. Please retry.',
      502,
      modelUsed
    );
  }

  const validation = AIExtractionPayloadSchema.safeParse(parsedJson);
  if (!validation.success) {
    const issueSummary = validation.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
      .join('; ');
    throw new GeminiExtractionError(
      'MALFORMED_AI_RESPONSE',
      `AI response failed strict schema validation (${issueSummary}). Please retry.`,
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

  if (!apiKey) {
    throw new GeminiExtractionError(
      'MISSING_API_KEY',
      'Server configuration incomplete: GEMINI_API_KEY is not configured in environment variables.',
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
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          abortSignal: controller.signal,
        },
      });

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
      // If configured model is deprecated/unavailable (404), retry once with DEFAULT_GEMINI_MODEL
      if (model !== DEFAULT_GEMINI_MODEL && (msg.includes('404') || msg.includes('not_found') || msg.includes('no longer available'))) {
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
        'AI extraction timed out after 25 seconds. Please try analyzing again.',
        504,
        model
      );
    }

    if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
      throw new GeminiExtractionError(
        'RATE_LIMIT',
        'Gemini API rate limit reached. Wait a few seconds and retry.',
        429,
        model
      );
    }

    if (lower.includes('api key') || lower.includes('permission') || lower.includes('401') || lower.includes('403')) {
      throw new GeminiExtractionError(
        'UPSTREAM_ERROR',
        'Gemini API authentication failed. Verify the server GEMINI_API_KEY configuration.',
        502,
        model
      );
    }

    throw new GeminiExtractionError(
      'UPSTREAM_ERROR',
      `Gemini API request failed: ${sanitizeUpstreamMessage(message)}`,
      502,
      model
    );
  }
}
