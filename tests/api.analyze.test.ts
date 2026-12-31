import { describe, expect, it } from 'vitest';
import { POST as analyzePost } from '@/app/api/analyze/route';
import { GeminiExtractionError, parseAndValidateAIResponse } from '@/lib/ai/gemini';
import { AnalyzeRequestSchema } from '@/lib/schemas';

describe('API Validation, Malformed AI Output & Error Handling', () => {
  it('rejects empty and overly long inputs at the schema boundary', () => {
    const emptyRes = AnalyzeRequestSchema.safeParse({
      domain: 'Website',
      requestText: '   ',
    });
    expect(emptyRes.success).toBe(false);

    const tooLong = 'a'.repeat(20005);
    const longRes = AnalyzeRequestSchema.safeParse({
      domain: 'Website',
      requestText: tooLong,
    });
    expect(longRes.success).toBe(false);

    const validLong = 'Need a 5-page website. '.repeat(200);
    const validRes = AnalyzeRequestSchema.safeParse({
      domain: 'Website',
      requestText: validLong,
    });
    expect(validRes.success).toBe(true);
  });

  it('rejects malformed AI JSON, empty AI responses, and missing schema fields', () => {
    expect(() => parseAndValidateAIResponse('', 'gemini-2.5-flash')).toThrowError(
      GeminiExtractionError
    );

    expect(() => parseAndValidateAIResponse('{not valid json', 'gemini-2.5-flash')).toThrowError(
      GeminiExtractionError
    );

    expect(() =>
      parseAndValidateAIResponse(
        JSON.stringify({ projectSummary: 'Missing requirements array' }),
        'gemini-2.5-flash'
      )
    ).toThrowError(GeminiExtractionError);

    expect(() =>
      parseAndValidateAIResponse(
        JSON.stringify({
          projectSummary: 'Bad enum test',
          requirements: [
            {
              id: 'r1',
              title: 'Something',
              category: 'Deliverables',
              sourceQuote: null,
              classification: 'INVENTED_STATUS',
              explanation: 'Bad enum',
              priority: 'HIGH',
            },
          ],
        }),
        'gemini-2.5-flash'
      )
    ).toThrowError(GeminiExtractionError);
  });

  it('returns 400 validation error on invalid JSON or empty requestText', async () => {
    const badJsonReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not-json',
    });
    const badJsonRes = await analyzePost(badJsonReq);
    expect(badJsonRes.status).toBe(400);

    const emptyTextReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain: 'Website', requestText: '' }),
    });
    const emptyTextRes = await analyzePost(emptyTextReq);
    expect(emptyTextRes.status).toBe(400);

    const oversizedReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
      body: JSON.stringify({ domain: 'Website', requestText: 'x'.repeat(55_000) }),
    });
    const oversizedRes = await analyzePost(oversizedReq);
    expect(oversizedRes.status).toBe(413);
  });

  it('returns 503 MISSING_API_KEY instead of substituting fake AI output when GEMINI_API_KEY is absent', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const req = new Request('http://localhost/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: 'Website',
          requestText: 'Build a modern website for my bakery.',
        }),
      });
      const res = await analyzePost(req);
      const data = await res.json();
      expect(res.status).toBe(503);
      expect(data.error.code).toBe('MISSING_API_KEY');
      expect(data.requirements).toBeUndefined();
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
