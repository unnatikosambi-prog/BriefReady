import { NextResponse } from 'next/server';
import {
  extractRequirementsWithGemini,
  GeminiExtractionError,
  getConfiguredGeminiModel,
} from '@/lib/ai/gemini';
import { analyzeClientRequest } from '@/lib/pipeline';
import { AnalyzeRequestSchema } from '@/lib/schemas';
import {
  buildExtractionCacheKey,
  checkAndConsumeDailyBudget,
  checkIpRateLimit,
  getCachedExtraction,
  getServerGuardConfig,
  hashClientIp,
  runWithInFlightDedup,
  setCachedExtraction,
} from '@/lib/server/guard';

export const maxDuration = 60;

const MAX_RAW_BODY_BYTES = 16_000;

export async function POST(request: Request) {
  const clientIp =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local';

  const guardConfig = getServerGuardConfig();
  const rateCheck = await checkIpRateLimit(clientIp, guardConfig);

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: {
          code: 'RATE_LIMIT',
          message: 'Too many requests. Please try again shortly.',
        },
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_BODY',
          message: 'Could not read request payload.',
        },
      },
      { status: 400 }
    );
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_RAW_BODY_BYTES) {
    return NextResponse.json(
      {
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Client request exceeds the maximum allowed size.',
        },
      },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_JSON',
          message: 'Request body must be valid JSON.',
        },
      },
      { status: 400 }
    );
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? 'Invalid analysis request.',
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        },
      },
      { status: 400 }
    );
  }

  try {
    const analysis = await analyzeClientRequest(
      {
        projectLabel: parsed.data.projectLabel,
        domain: parsed.data.domain,
        contextNote: parsed.data.contextNote,
        requestText: parsed.data.requestText,
      },
      async (extractorArgs) => {
        const cacheKey = buildExtractionCacheKey(
          extractorArgs.domain,
          extractorArgs.originalRequest
        );
        const cached = getCachedExtraction(cacheKey);
        if (cached) {
          return cached;
        }

        return runWithInFlightDedup(cacheKey, async () => {
          const freshCheck = getCachedExtraction(cacheKey);
          if (freshCheck) return freshCheck;

          // Ensure credentials exist before consuming a unit of daily AI budget
          if (!process.env.GEMINI_API_KEY?.trim()) {
            throw new GeminiExtractionError(
              'MISSING_API_KEY',
              'The analysis service is temporarily unavailable.',
              503,
              getConfiguredGeminiModel()
            );
          }

          const budget = await checkAndConsumeDailyBudget(guardConfig);
          if (!budget.allowed) {
            throw new GeminiExtractionError(
              'DAILY_LIMIT_REACHED',
              'The daily analysis limit has been reached. Please try again later.',
              429,
              getConfiguredGeminiModel()
            );
          }

          const fresh = await extractRequirementsWithGemini(extractorArgs);
          setCachedExtraction(
            cacheKey,
            fresh,
            guardConfig.cacheTtlMs,
            guardConfig.maxCacheEntries
          );
          return fresh;
        });
      }
    );

    return NextResponse.json(analysis, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof GeminiExtractionError) {
      const ipHash = hashClientIp(clientIp);
      console.warn(`[BriefReady API] code=${err.code} status=${err.statusCode} ip=${ipHash}`);
      return NextResponse.json(
        {
          error: {
            code: err.code,
            message: err.message,
          },
        },
        {
          status: err.statusCode,
          headers:
            err.statusCode === 429 ? { 'Retry-After': '60' } : undefined,
        }
      );
    }

    console.error('[BriefReady API] Unexpected internal error');
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'The analysis service is temporarily unavailable.',
        },
      },
      { status: 500 }
    );
  }
}
