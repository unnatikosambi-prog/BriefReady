import { beforeEach, describe, expect, it } from 'vitest';
import { POST as analyzePost } from '@/app/api/analyze/route';
import {
  GeminiExtractionError,
  getConfiguredMaxOutputTokens,
  parseAndValidateAIResponse,
  sanitizeUpstreamMessage,
} from '@/lib/ai/gemini';
import { AnalyzeRequestSchema, MAX_REQUEST_CHARS } from '@/lib/schemas';
import {
  _resetGuardStateForTests,
  buildExtractionCacheKey,
  checkAndConsumeDailyBudget,
  getCachedExtraction,
  hashClientIp,
  runWithInFlightDedup,
  setCachedExtraction,
} from '@/lib/server/guard';

describe('API Validation, Security Protections, Rate Limits & Error Handling', () => {
  beforeEach(() => {
    _resetGuardStateForTests();
  });

  it('rejects empty and overly long inputs at the schema boundary (5,000 char cap)', () => {
    const emptyRes = AnalyzeRequestSchema.safeParse({
      domain: 'Website',
      requestText: '   ',
    });
    expect(emptyRes.success).toBe(false);

    const tooLong = 'a'.repeat(MAX_REQUEST_CHARS + 5);
    const longRes = AnalyzeRequestSchema.safeParse({
      domain: 'Website',
      requestText: tooLong,
    });
    expect(longRes.success).toBe(false);

    const validLong = 'Need a 5-page website. '.repeat(200); // 4,600 chars
    const validRes = AnalyzeRequestSchema.safeParse({
      domain: 'Website',
      requestText: validLong,
    });
    expect(validRes.success).toBe(true);
  });

  it('rejects malformed AI JSON, empty AI responses, and missing schema fields', () => {
    expect(() => parseAndValidateAIResponse('', 'gemini-3.5-flash-lite')).toThrowError(
      GeminiExtractionError
    );

    expect(() => parseAndValidateAIResponse('{not valid json', 'gemini-3.5-flash-lite')).toThrowError(
      GeminiExtractionError
    );

    expect(() =>
      parseAndValidateAIResponse(
        JSON.stringify({ projectSummary: 'Missing requirements array' }),
        'gemini-3.5-flash-lite'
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
        'gemini-3.5-flash-lite'
      )
    ).toThrowError(GeminiExtractionError);
  });

  it('returns 400 validation error on invalid JSON / empty text and 413 on oversized bodies', async () => {
    const badJsonReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
      body: 'not-json',
    });
    const badJsonRes = await analyzePost(badJsonReq);
    expect(badJsonRes.status).toBe(400);

    const emptyTextReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
      body: JSON.stringify({ domain: 'Website', requestText: '' }),
    });
    const emptyTextRes = await analyzePost(emptyTextReq);
    expect(emptyTextRes.status).toBe(400);

    const oversizedReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.3' },
      body: JSON.stringify({ domain: 'Website', requestText: 'x'.repeat(20_000) }),
    });
    const oversizedRes = await analyzePost(oversizedReq);
    expect(oversizedRes.status).toBe(413);
  });

  it('returns clean 503 MISSING_API_KEY without leaking secrets or substituting fake output', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const req = new Request('http://localhost/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.4' },
        body: JSON.stringify({
          domain: 'Website',
          requestText: 'Build a modern website for my bakery.',
        }),
      });
      const res = await analyzePost(req);
      const data = await res.json();
      expect(res.status).toBe(503);
      expect(data.error.code).toBe('MISSING_API_KEY');
      expect(data.error.message).toBe('The analysis service is temporarily unavailable.');
      expect(JSON.stringify(data)).not.toContain('GEMINI_API_KEY');
      expect(data.requirements).toBeUndefined();
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });

  it('enforces per-IP rate limiting with safe 429 error messages', async () => {
    const prevLimit = process.env.BRIEFREADY_IP_LIMIT_PER_MIN;
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.BRIEFREADY_IP_LIMIT_PER_MIN = '2';
    delete process.env.GEMINI_API_KEY;

    try {
      const makeReq = () =>
        new Request('http://localhost/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.99' },
          body: JSON.stringify({
            domain: 'Website',
            requestText: 'Need a modern bakery website ASAP.',
          }),
        });

      expect((await analyzePost(makeReq())).status).toBe(503);
      expect((await analyzePost(makeReq())).status).toBe(503);

      const third = await analyzePost(makeReq());
      const thirdData = await third.json();
      expect(third.status).toBe(429);
      expect(thirdData.error.code).toBe('RATE_LIMIT');
      expect(thirdData.error.message).toBe('Too many requests. Please try again shortly.');
      expect(third.headers.get('Retry-After')).toBeTruthy();
    } finally {
      if (prevLimit !== undefined) process.env.BRIEFREADY_IP_LIMIT_PER_MIN = prevLimit;
      else delete process.env.BRIEFREADY_IP_LIMIT_PER_MIN;
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('enforces configurable global daily AI budget cleanly', async () => {
    const prevBudget = process.env.BRIEFREADY_DAILY_BUDGET;
    process.env.BRIEFREADY_DAILY_BUDGET = '2';

    try {
      expect((await checkAndConsumeDailyBudget()).allowed).toBe(true);
      expect((await checkAndConsumeDailyBudget()).allowed).toBe(true);
      const third = await checkAndConsumeDailyBudget();
      expect(third.allowed).toBe(false);
      expect(third.limit).toBe(2);
    } finally {
      if (prevBudget !== undefined) process.env.BRIEFREADY_DAILY_BUDGET = prevBudget;
      else delete process.env.BRIEFREADY_DAILY_BUDGET;
    }
  });

  it('caches identical extractions using SHA-256 keys without retaining raw text and deduplicates concurrent runs', async () => {
    const text = 'Need a modern bakery website live ASAP with contact form.';
    const cacheKey = buildExtractionCacheKey('Website', text);
    expect(cacheKey).toHaveLength(64);
    expect(cacheKey).not.toContain('bakery');

    // Hashed IP does not retain raw client IP string
    const ipHash = hashClientIp('203.0.113.55');
    expect(ipHash).toHaveLength(16);
    expect(ipHash).not.toContain('203.0.113.55');

    let upstreamCalls = 0;
    const sampleExtraction = {
      modelUsed: 'gemini-3.5-flash-lite',
      payload: {
        projectSummary: 'Bakery website with contact form.',
        requirements: [],
        contradictionsAndTensions: [],
      },
    };

    const [a, b] = await Promise.all([
      runWithInFlightDedup(cacheKey, async () => {
        upstreamCalls++;
        await new Promise((r) => setTimeout(r, 15));
        return sampleExtraction;
      }),
      runWithInFlightDedup(cacheKey, async () => {
        upstreamCalls++;
        return sampleExtraction;
      }),
    ]);

    expect(upstreamCalls).toBe(1);
    expect(a).toEqual(b);

    setCachedExtraction(cacheKey, a);
    expect(getCachedExtraction(cacheKey)).toEqual(sampleExtraction);
  });

  it('sanitizes potential API keys/tokens and bounds output token limits', () => {
    const leaked = 'Error fetching https://example.com?key=AIzaSyTestSecretKey12345678901234 with Bearer tok_abc123';
    const cleaned = sanitizeUpstreamMessage(leaked);
    expect(cleaned).not.toContain('AIzaSyTestSecretKey');
    expect(cleaned).not.toContain('tok_abc123');
    expect(cleaned).toContain('[REDACTED]');

    const prevMax = process.env.GEMINI_MAX_OUTPUT_TOKENS;
    process.env.GEMINI_MAX_OUTPUT_TOKENS = '99999';
    expect(getConfiguredMaxOutputTokens()).toBe(4096);
    if (prevMax !== undefined) process.env.GEMINI_MAX_OUTPUT_TOKENS = prevMax;
    else delete process.env.GEMINI_MAX_OUTPUT_TOKENS;
  });
});
