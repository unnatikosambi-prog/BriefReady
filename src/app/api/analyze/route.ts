import { NextResponse } from 'next/server';
import { GeminiExtractionError } from '@/lib/ai/gemini';
import { analyzeClientRequest } from '@/lib/pipeline';
import { AnalyzeRequestSchema } from '@/lib/schemas';

export const maxDuration = 60;

const MAX_RAW_BODY_BYTES = 50_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const ipWindowLog = new Map<string, number[]>();

function isRateLimited(clientIp: string): boolean {
  const now = Date.now();
  const timestamps = (ipWindowLog.get(clientIp) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipWindowLog.set(clientIp, timestamps);
    return true;
  }
  timestamps.push(now);
  ipWindowLog.set(clientIp, timestamps);
  return false;
}

export async function POST(request: Request) {
  const clientIp =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local';

  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      {
        error: {
          code: 'RATE_LIMIT',
          message: 'Too many analysis requests in a short window. Please wait a minute and retry.',
        },
      },
      { status: 429 }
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

  if (rawBody.length > MAX_RAW_BODY_BYTES) {
    return NextResponse.json(
      {
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds the maximum allowed size.',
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
    const analysis = await analyzeClientRequest({
      projectLabel: parsed.data.projectLabel,
      domain: parsed.data.domain,
      contextNote: parsed.data.contextNote,
      requestText: parsed.data.requestText,
    });
    return NextResponse.json(analysis, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof GeminiExtractionError) {
      return NextResponse.json(
        {
          error: {
            code: err.code,
            message: err.message,
            modelAttempted: err.modelAttempted,
          },
        },
        { status: err.statusCode }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Unexpected error while analyzing request. Please retry.',
        },
      },
      { status: 500 }
    );
  }
}
