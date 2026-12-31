import { createHash } from 'node:crypto';
import type { GeminiExtractionResult } from '@/lib/ai/gemini';
import type { ProjectDomain } from '@/lib/types';

export interface ServerGuardConfig {
  ipLimitPerMinute: number;
  dailyBudget: number;
  cacheTtlMs: number;
  maxCacheEntries: number;
  persistentStoreConfigured: boolean;
}

interface CacheEntry {
  result: GeminiExtractionResult;
  expiresAt: number;
}

const extractionCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<GeminiExtractionResult>>();
const memoryMinuteWindows = new Map<string, { count: number; resetAt: number }>();
const memoryDailyCounts = new Map<string, number>();

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function hasValidUpstashConfig(): {
  configured: boolean;
  url: string | null;
  token: string | null;
} {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (
    !url ||
    !token ||
    !/^https?:\/\/.+/i.test(url) ||
    url.includes('your_upstash') ||
    url.includes('your-instance') ||
    token.includes('your_upstash')
  ) {
    return { configured: false, url: null, token: null };
  }
  return { configured: true, url: url.replace(/\/$/, ''), token };
}

export function getServerGuardConfig(): ServerGuardConfig {
  const upstash = hasValidUpstashConfig();

  return {
    ipLimitPerMinute: parsePositiveInt(process.env.BRIEFREADY_IP_LIMIT_PER_MIN, 8),
    dailyBudget: parsePositiveInt(process.env.BRIEFREADY_DAILY_BUDGET, 250),
    cacheTtlMs: 10 * 60 * 1000,
    maxCacheEntries: 100,
    persistentStoreConfigured: upstash.configured,
  };
}

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getMinuteBucket(): number {
  return Math.floor(Date.now() / 60_000);
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/**
 * Privacy-preserving cache key: hashes domain + trimmed exact request text so raw user messages
 * are never stored in cache indexes or Redis keys.
 */
export function buildExtractionCacheKey(domain: ProjectDomain, requestText: string): string {
  return sha256Hex(`${domain}\0${requestText.trim()}`);
}

/**
 * Privacy-preserving IP identifier scoped cleanly per day so raw IPs are never stored in logs or Redis.
 */
export function hashClientIp(rawIp: string, dayKey = getUtcDayKey()): string {
  const salt = process.env.BRIEFREADY_RATE_SALT?.trim() || 'briefready-mvp-rate-salt';
  return sha256Hex(`${rawIp}|${dayKey}|${salt}`).slice(0, 16);
}

export function getCachedExtraction(cacheKey: string): GeminiExtractionResult | null {
  const entry = extractionCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    extractionCache.delete(cacheKey);
    return null;
  }
  return entry.result;
}

export function setCachedExtraction(
  cacheKey: string,
  result: GeminiExtractionResult,
  ttlMs = 10 * 60 * 1000,
  maxEntries = 100
): void {
  if (extractionCache.size >= maxEntries) {
    const oldestKey = extractionCache.keys().next().value;
    if (oldestKey) extractionCache.delete(oldestKey);
  }
  extractionCache.set(cacheKey, {
    result,
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Deduplicates simultaneous identical analysis requests (e.g., accidental double clicks
 * or duplicate parallel requests) so Gemini is called at most once.
 */
export async function runWithInFlightDedup(
  cacheKey: string,
  factory: () => Promise<GeminiExtractionResult>
): Promise<GeminiExtractionResult> {
  const existing = inFlightRequests.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = factory().finally(() => {
    inFlightRequests.delete(cacheKey);
  });
  inFlightRequests.set(cacheKey, promise);
  return promise;
}

async function runUpstashPipeline(
  commands: Array<Array<string | number>>
): Promise<Array<{ result?: unknown; error?: string }> | null> {
  const upstash = hasValidUpstashConfig();
  if (!upstash.configured || !upstash.url || !upstash.token) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${upstash.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstash.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(`[BriefReady Guard] Upstash REST status=${res.status}; using in-memory fallback.`);
      return null;
    }
    const data = await res.json();
    if (!Array.isArray(data) || data.some((entry) => entry && typeof entry === 'object' && 'error' in entry && entry.error)) {
      console.warn('[BriefReady Guard] Upstash REST command error; using in-memory fallback.');
      return null;
    }
    return data;
  } catch {
    console.warn('[BriefReady Guard] Upstash REST unreachable; using in-memory fallback.');
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkIpRateLimit(
  rawIp: string,
  config = getServerGuardConfig()
): Promise<{ allowed: boolean; retryAfterSeconds: number; persistent: boolean }> {
  const dayKey = getUtcDayKey();
  const ipHash = hashClientIp(rawIp, dayKey);
  const minuteBucket = getMinuteBucket();
  const redisKey = `br:rl:${minuteBucket}:${ipHash}`;

  if (config.persistentStoreConfigured) {
    const pipelineRes = await runUpstashPipeline([
      ['INCR', redisKey],
      ['EXPIRE', redisKey, 90],
    ]);
    const count = Number(pipelineRes?.[0]?.result);
    if (Number.isFinite(count) && count > 0) {
      return {
        allowed: count <= config.ipLimitPerMinute,
        retryAfterSeconds: Math.max(5, 60 - (Math.floor(Date.now() / 1000) % 60)),
        persistent: true,
      };
    }
  }

  // Fallback in-memory counter for local / single-instance runtimes
  const now = Date.now();
  for (const [key, entry] of memoryMinuteWindows.entries()) {
    if (entry.resetAt <= now) {
      memoryMinuteWindows.delete(key);
    }
  }

  const memKey = `${minuteBucket}:${ipHash}`;
  const current = memoryMinuteWindows.get(memKey);
  const nextCount = (current?.count ?? 0) + 1;
  memoryMinuteWindows.set(memKey, { count: nextCount, resetAt: now + 65_000 });

  return {
    allowed: nextCount <= config.ipLimitPerMinute,
    retryAfterSeconds: Math.max(5, 60 - (Math.floor(now / 1000) % 60)),
    persistent: false,
  };
}

export async function checkAndConsumeDailyBudget(
  config = getServerGuardConfig()
): Promise<{ allowed: boolean; count: number; limit: number; persistent: boolean }> {
  const dayKey = getUtcDayKey();
  const redisKey = `br:daily:${dayKey}`;

  if (config.persistentStoreConfigured) {
    const pipelineRes = await runUpstashPipeline([
      ['INCR', redisKey],
      ['EXPIRE', redisKey, 90_000],
    ]);
    const count = Number(pipelineRes?.[0]?.result);
    if (Number.isFinite(count) && count > 0) {
      return {
        allowed: count <= config.dailyBudget,
        count,
        limit: config.dailyBudget,
        persistent: true,
      };
    }
  }

  const current = memoryDailyCounts.get(dayKey) ?? 0;
  if (current >= config.dailyBudget) {
    return {
      allowed: false,
      count: current,
      limit: config.dailyBudget,
      persistent: false,
    };
  }

  const nextCount = current + 1;
  memoryDailyCounts.clear();
  memoryDailyCounts.set(dayKey, nextCount);
  return {
    allowed: true,
    count: nextCount,
    limit: config.dailyBudget,
    persistent: false,
  };
}

export function _resetGuardStateForTests(): void {
  extractionCache.clear();
  inFlightRequests.clear();
  memoryMinuteWindows.clear();
  memoryDailyCounts.clear();
}
