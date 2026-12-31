import { NextResponse } from 'next/server';
import { GeminiExtractionError } from '@/lib/ai/gemini';
import { analyzeClientRequest } from '@/lib/pipeline';
import { AnalyzeRequestSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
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
