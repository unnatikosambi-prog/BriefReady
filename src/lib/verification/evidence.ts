import type { EvidenceMatchResult, MatchedTokenDetail } from '../types';
import {
  areHinglishEquivalent,
  buildNormalizedWithMap,
  isHinglishToken,
  normalizePhrase,
  tokenizeWithOffsets,
  type SourceToken,
} from './normalize';

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'be',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'with',
  'by',
  'and',
  'or',
  'it',
  'this',
  'that',
  'we',
  'our',
  'my',
  'me',
  'i',
  'ke',
  'ka',
  'ki',
  'se',
  'mein',
  'me',
  'hai',
  'ho',
  'ek',
]);

/**
 * Computes Damerau-Levenshtein distance (handles adjacent transpositions cleanly like "websiet" -> "website").
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function charBigramDice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      intersection++;
      bigramsA.set(bg, count - 1);
    }
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

function scoreTokenPair(
  sourceAlpha: string,
  queryAlpha: string,
  allowHinglish: boolean
): { score: number; matchType: 'exact' | 'typo' | 'hinglish' } | null {
  if (sourceAlpha === queryAlpha) {
    return { score: 1.0, matchType: 'exact' };
  }

  if (allowHinglish && areHinglishEquivalent(sourceAlpha, queryAlpha)) {
    return { score: 0.88, matchType: 'hinglish' };
  }

  // Safeguard against false fuzzy positives on tiny words
  const maxLen = Math.max(sourceAlpha.length, queryAlpha.length);
  const minLen = Math.min(sourceAlpha.length, queryAlpha.length);
  if (minLen < 3 || maxLen < 4) {
    return null;
  }

  const dist = damerauLevenshtein(sourceAlpha, queryAlpha);
  const maxAllowedDist = maxLen >= 7 ? 2 : 1;
  if (dist <= maxAllowedDist) {
    const editSim = 1 - dist / maxLen;
    if (editSim >= 0.72) {
      return { score: editSim, matchType: 'typo' };
    }
  }

  // Fallback for moderate spelling distortions in longer domain words (e.g. "ecomerce" vs "ecommerce")
  if (minLen >= 6) {
    const dice = charBigramDice(sourceAlpha, queryAlpha);
    if (dice >= 0.78 && sourceAlpha[0] === queryAlpha[0]) {
      return { score: dice * 0.94, matchType: 'typo' };
    }
  }

  return null;
}

interface WindowMatchCandidate {
  score: number;
  startTokenIdx: number;
  endTokenIdx: number;
  matchedContentCount: number;
  totalQueryContentCount: number;
  usedHinglish: boolean;
  usedTypo: boolean;
  matchedTokens: MatchedTokenDetail[];
}

function normalizeQueryForHinglish(query: string): string {
  return query
    .replace(/\b(?:do|does)\s+not\b/gi, 'not')
    .replace(/\bright\s+now\b|\bat\s+this\s+stage\b|\bfor\s+now\b/gi, 'now')
    .replace(/\bin\s+(?:the\s+)?future\b/gi, 'future')
    .replace(/\bwant\s+to\s+(build|create|make)\b/gi, '$1')
    .replace(/\bneed\s+to\s+(have|include|add)\b/gi, '$1');
}

function findBestHinglishBagWindow(
  sourceTokens: SourceToken[],
  rawQuery: string
): WindowMatchCandidate | null {
  const normalizedQuery = normalizeQueryForHinglish(rawQuery);
  const queryTokens = tokenizeWithOffsets(normalizedQuery);
  if (sourceTokens.length === 0 || queryTokens.length === 0) return null;

  const queryContentCount =
    queryTokens.filter((t) => !STOP_WORDS.has(t.alpha)).length || queryTokens.length;
  let best: WindowMatchCandidate | null = null;

  const maxSpan = Math.min(sourceTokens.length, queryTokens.length + 3);
  const minSpan = Math.max(1, queryTokens.length - 1);

  for (let startIdx = 0; startIdx < sourceTokens.length; startIdx++) {
    for (let span = minSpan; span <= maxSpan && startIdx + span <= sourceTokens.length; span++) {
      const windowTokens = sourceTokens.slice(startIdx, startIdx + span);
      const usedSourceIdx = new Set<number>();
      let scoreSum = 0;
      let matchedContent = 0;
      let usedHinglish = false;
      let usedTypo = false;
      const details: MatchedTokenDetail[] = [];
      const matchedSourcePositions: number[] = [];

      // Order-flexible matching handles English SVO vs Hinglish SOV word order differences
      for (const qTok of queryTokens) {
        let bestLocal: {
          wIdx: number;
          score: number;
          matchType: 'exact' | 'typo' | 'hinglish';
        } | null = null;

        for (let wIdx = 0; wIdx < windowTokens.length; wIdx++) {
          if (usedSourceIdx.has(wIdx)) continue;
          const res = scoreTokenPair(windowTokens[wIdx].alpha, qTok.alpha, true);
          if (res && (!bestLocal || res.score > bestLocal.score)) {
            bestLocal = { wIdx, ...res };
          }
        }

        if (bestLocal) {
          usedSourceIdx.add(bestLocal.wIdx);
          matchedSourcePositions.push(bestLocal.wIdx);
          scoreSum += bestLocal.score;
          if (!STOP_WORDS.has(qTok.alpha)) matchedContent++;
          if (bestLocal.matchType === 'hinglish') usedHinglish = true;
          if (bestLocal.matchType === 'typo') usedTypo = true;
          details.push({
            sourceToken: windowTokens[bestLocal.wIdx].raw,
            queryToken: qTok.raw,
            matchType: bestLocal.matchType,
          });
        }
      }

      if (details.length === 0 || matchedSourcePositions.length === 0) continue;

      const tightStartOffset = Math.min(...matchedSourcePositions);
      const tightEndOffset = Math.max(...matchedSourcePositions);
      const tightSpanLen = tightEndOffset - tightStartOffset + 1;

      const denominator = Math.max(queryTokens.length, details.length);
      const excessPenalty = Math.max(0, tightSpanLen - details.length) * 0.06;
      const rawScore = Math.max(0, scoreSum / denominator - excessPenalty);
      const contentCoverage = matchedContent / queryContentCount;

      if (contentCoverage < 0.65) continue;

      if (!best || rawScore > best.score) {
        best = {
          score: Number(rawScore.toFixed(3)),
          startTokenIdx: startIdx + tightStartOffset,
          endTokenIdx: startIdx + tightEndOffset,
          matchedContentCount: matchedContent,
          totalQueryContentCount: queryContentCount,
          usedHinglish,
          usedTypo,
          matchedTokens: details,
        };
      }
    }
  }

  return best;
}

function findBestTokenWindow(
  sourceTokens: SourceToken[],
  queryTokens: SourceToken[],
  allowHinglish: boolean
): WindowMatchCandidate | null {
  if (sourceTokens.length === 0 || queryTokens.length === 0) return null;

  const queryContentCount = queryTokens.filter((t) => !STOP_WORDS.has(t.alpha)).length || queryTokens.length;
  let best: WindowMatchCandidate | null = null;

  // Also check concatenated adjacent token matching (e.g. "e commerce" <-> "ecommerce")
  const maxSpan = Math.min(sourceTokens.length, queryTokens.length + 3);
  const minSpan = Math.max(1, queryTokens.length - 1);

  for (let startIdx = 0; startIdx < sourceTokens.length; startIdx++) {
    for (let span = minSpan; span <= maxSpan && startIdx + span <= sourceTokens.length; span++) {
      const windowTokens = sourceTokens.slice(startIdx, startIdx + span);

      // Greedy monotonic alignment of query tokens to window tokens (handles merged/split compounds too)
      let wPtr = 0;
      let qPtr = 0;
      let scoreSum = 0;
      let matchedContent = 0;
      let usedHinglish = false;
      let usedTypo = false;
      const details: MatchedTokenDetail[] = [];

      while (qPtr < queryTokens.length && wPtr < windowTokens.length) {
        const qTok = queryTokens[qPtr];

        // Try 1-to-1 match at current or next window token (max 1 skipped filler token)
        let matched = false;
        for (let lookahead = 0; lookahead <= 1 && wPtr + lookahead < windowTokens.length; lookahead++) {
          const sTok = windowTokens[wPtr + lookahead];
          const res = scoreTokenPair(sTok.alpha, qTok.alpha, allowHinglish);
          if (res) {
            scoreSum += res.score;
            if (!STOP_WORDS.has(qTok.alpha)) matchedContent++;
            if (res.matchType === 'hinglish') usedHinglish = true;
            if (res.matchType === 'typo') usedTypo = true;
            details.push({
              sourceToken: sTok.raw,
              queryToken: qTok.raw,
              matchType: res.matchType,
            });
            wPtr += lookahead + 1;
            qPtr++;
            matched = true;
            break;
          }
        }
        if (matched) continue;

        // Try merging two adjacent source tokens against one query token ("e" + "commerce" -> "ecommerce")
        if (wPtr + 1 < windowTokens.length) {
          const mergedSource = windowTokens[wPtr].alpha + windowTokens[wPtr + 1].alpha;
          const res = scoreTokenPair(mergedSource, qTok.alpha, allowHinglish);
          if (res) {
            scoreSum += res.score;
            if (!STOP_WORDS.has(qTok.alpha)) matchedContent++;
            if (res.matchType === 'hinglish') usedHinglish = true;
            if (res.matchType === 'typo') usedTypo = true;
            details.push({
              sourceToken: `${windowTokens[wPtr].raw} ${windowTokens[wPtr + 1].raw}`,
              queryToken: qTok.raw,
              matchType: res.matchType,
            });
            wPtr += 2;
            qPtr++;
            continue;
          }
        }

        // Try merging two adjacent query tokens against one source token
        if (qPtr + 1 < queryTokens.length) {
          const mergedQuery = qTok.alpha + queryTokens[qPtr + 1].alpha;
          const res = scoreTokenPair(windowTokens[wPtr].alpha, mergedQuery, allowHinglish);
          if (res) {
            scoreSum += res.score;
            if (!STOP_WORDS.has(qTok.alpha) || !STOP_WORDS.has(queryTokens[qPtr + 1].alpha)) {
              matchedContent++;
            }
            if (res.matchType === 'hinglish') usedHinglish = true;
            if (res.matchType === 'typo') usedTypo = true;
            details.push({
              sourceToken: windowTokens[wPtr].raw,
              queryToken: `${qTok.raw} ${queryTokens[qPtr + 1].raw}`,
              matchType: res.matchType,
            });
            wPtr++;
            qPtr += 2;
            continue;
          }
        }

        // No match for this query token
        qPtr++;
      }

      if (details.length === 0) continue;

      const denominator = Math.max(queryTokens.length, details.length);
      const excessPenalty = Math.max(0, windowTokens.length - details.length) * 0.06;
      const rawScore = Math.max(0, scoreSum / denominator - excessPenalty);
      const contentCoverage = matchedContent / queryContentCount;

      // Safeguard: require substantial content word coverage so stray stopwords never verify
      if (contentCoverage < 0.6) continue;

      if (!best || rawScore > best.score) {
        best = {
          score: Number(rawScore.toFixed(3)),
          startTokenIdx: startIdx,
          endTokenIdx: startIdx + span - 1,
          matchedContentCount: matchedContent,
          totalQueryContentCount: queryContentCount,
          usedHinglish,
          usedTypo,
          matchedTokens: details,
        };
      }
    }
  }

  return best;
}

/**
 * Checks whether a local prefix/span around [startIndex, endIndex] contains active negation cues.
 */
export function hasNegationNearSpan(
  sourceText: string,
  startIndex: number,
  endIndex: number
): { hasNegation: boolean; cueFound: string | null } {
  const clauseLeftStart = Math.max(0, startIndex - 45);
  const rawPrefix = sourceText.slice(clauseLeftStart, startIndex);
  // Don't cross sentence/semicolon boundaries backwards
  const lastBreak = Math.max(
    rawPrefix.lastIndexOf('.'),
    rawPrefix.lastIndexOf(';'),
    rawPrefix.lastIndexOf('\n'),
    rawPrefix.lastIndexOf(',')
  );
  const prefix = lastBreak !== -1 ? rawPrefix.slice(lastBreak + 1) : rawPrefix;

  const spanPlusTail = sourceText.slice(startIndex, Math.min(sourceText.length, endIndex + 30));
  const nextBreak = spanPlusTail.search(/[.;\n]/);
  const localSpan = nextBreak === -1 ? spanPlusTail : spanPlusTail.slice(0, nextBreak);

  const combined = `${prefix} ${localSpan}`;
  const negationChecks: Array<{ cue: string; regex: RegExp }> = [
    { cue: 'do not / don\'t', regex: /\b(?:do\s+not|don['’]t|does\s+not|doesn['’]t)\b/i },
    { cue: 'not needed / no need', regex: /\b(?:not\s+(?:needed|required|necessary|wanted)|no\s+need)\b/i },
    { cue: 'skip / exclude / without / avoid', regex: /\b(?:skip|exclud(?:e|ing|ed)|without|avoid|omit)\b/i },
    { cue: 'no <item>', regex: /\bno\s+[a-z]/i },
    { cue: 'nahi / nhi / mat', regex: /\b(?:nahi|nhi|nahee|mat)\b/i },
  ];

  for (const check of negationChecks) {
    if (check.regex.test(combined)) {
      return { hasNegation: true, cueFound: check.cue };
    }
  }
  return { hasNegation: false, cueFound: null };
}

/**
 * Core Evidence Verification Engine (4-tier deterministic verification).
 * Independently verifies an AI-proposed quote against the preserved verbatim client request.
 */
export function verifyEvidenceQuote(
  originalText: string,
  proposedQuote: string | null,
  isMissingClaim = false
): EvidenceMatchResult {
  if (isMissingClaim && (!proposedQuote || !proposedQuote.trim())) {
    return {
      proposedQuote: null,
      method: 'NOT_APPLICABLE',
      verified: true,
      similarity: 1,
      matchedText: null,
      startIndex: null,
      endIndex: null,
      polarityConflict: false,
      reviewRequired: false,
      notes: ['Missing decision — not expected to carry a source quotation.'],
      matchedTokens: [],
    };
  }

  const trimmedQuote = proposedQuote?.trim() ?? '';
  if (!trimmedQuote) {
    return {
      proposedQuote: proposedQuote ?? null,
      method: 'NO_RELIABLE_MATCH',
      verified: false,
      similarity: 0,
      matchedText: null,
      startIndex: null,
      endIndex: null,
      polarityConflict: false,
      reviewRequired: true,
      notes: ['No supporting quotation provided for this requirement.'],
      matchedTokens: [],
    };
  }

  // Tier A: EXACT match
  const exactIdx = originalText.indexOf(trimmedQuote);
  if (exactIdx !== -1) {
    const matchedText = originalText.slice(exactIdx, exactIdx + trimmedQuote.length);
    const containsHinglish = tokenizeWithOffsets(matchedText).some((t) => isHinglishToken(t.alpha));
    return {
      proposedQuote: trimmedQuote,
      method: 'EXACT',
      verified: true,
      similarity: 1.0,
      matchedText,
      startIndex: exactIdx,
      endIndex: exactIdx + matchedText.length,
      polarityConflict: false,
      reviewRequired: false,
      notes: containsHinglish
        ? ['Verbatim exact match in original request (contains Hinglish phrasing — confirm interpretation).']
        : ['Verbatim exact match found in original request.'],
      matchedTokens: [],
    };
  }

  // Tier B1: NORMALISED (case, whitespace, quotes, dashes)
  const normSource = buildNormalizedWithMap(originalText, false);
  const normQuery = normalizePhrase(trimmedQuote, false);
  if (normQuery.length >= 2) {
    const idx = normSource.normalized.indexOf(normQuery);
    if (idx !== -1) {
      const startIndex = normSource.indexMap[idx];
      const endIndex = normSource.indexMap[idx + normQuery.length - 1] + 1;
      const matchedText = originalText.slice(startIndex, endIndex);
      return {
        proposedQuote: trimmedQuote,
        method: 'NORMALISED',
        verified: true,
        similarity: 0.98,
        matchedText,
        startIndex,
        endIndex,
        polarityConflict: false,
        reviewRequired: false,
        notes: ['Matched after normalizing case, whitespace, quotes, or dashes.'],
        matchedTokens: [],
      };
    }
  }

  // Tier B2: NORMALISED (punctuation-stripped)
  const alphaSource = buildNormalizedWithMap(originalText, true);
  const alphaQuery = normalizePhrase(trimmedQuote, true);
  if (alphaQuery.length >= 2) {
    const idx = alphaSource.normalized.indexOf(alphaQuery);
    if (idx !== -1) {
      const startIndex = alphaSource.indexMap[idx];
      const endIndex = alphaSource.indexMap[idx + alphaQuery.length - 1] + 1;
      const matchedText = originalText.slice(startIndex, endIndex);
      return {
        proposedQuote: trimmedQuote,
        method: 'NORMALISED',
        verified: true,
        similarity: 0.95,
        matchedText,
        startIndex,
        endIndex,
        polarityConflict: false,
        reviewRequired: false,
        notes: ['Matched after normalizing capitalization, spacing, and punctuation.'],
        matchedTokens: [],
      };
    }
  }

  const sourceTokens = tokenizeWithOffsets(originalText);
  const queryTokens = tokenizeWithOffsets(trimmedQuote);

  // Tier C: TYPO_TOLERANT (without Hinglish translation)
  const typoCandidate = findBestTokenWindow(sourceTokens, queryTokens, false);
  if (typoCandidate && typoCandidate.score >= 0.72) {
    const startIndex = sourceTokens[typoCandidate.startTokenIdx].start;
    const endIndex = sourceTokens[typoCandidate.endTokenIdx].end;
    const matchedText = originalText.slice(startIndex, endIndex);
    const uncertain = typoCandidate.score < 0.88;
    return {
      proposedQuote: trimmedQuote,
      method: 'TYPO_TOLERANT',
      verified: true,
      similarity: typoCandidate.score,
      matchedText,
      startIndex,
      endIndex,
      polarityConflict: false,
      reviewRequired: uncertain,
      notes: [
        uncertain
          ? `Typo-tolerant match (${Math.round(typoCandidate.score * 100)}% similarity). Human review advised before confirming.`
          : `Typo/transcription-tolerant match (${Math.round(typoCandidate.score * 100)}% similarity).`,
      ],
      matchedTokens: typoCandidate.matchedTokens,
    };
  }

  // Tier D: HINGLISH_AWARE (cross-lingual / transliteration equivalence, order-flexible for SOV/SVO)
  const hinglishCandidate = findBestHinglishBagWindow(sourceTokens, trimmedQuote);
  if (hinglishCandidate && hinglishCandidate.score >= 0.70) {
    const startIndex = sourceTokens[hinglishCandidate.startTokenIdx].start;
    const endIndex = sourceTokens[hinglishCandidate.endTokenIdx].end;
    const matchedText = originalText.slice(startIndex, endIndex);
    const hasCrossLingual = hinglishCandidate.usedHinglish;
    return {
      proposedQuote: trimmedQuote,
      method: hasCrossLingual ? 'HINGLISH_AWARE' : 'TYPO_TOLERANT',
      verified: true,
      similarity: hinglishCandidate.score,
      matchedText,
      startIndex,
      endIndex,
      polarityConflict: false,
      // Cross-lingual Hinglish paraphrased matches always warrant quick human confirmation
      reviewRequired: hasCrossLingual || hinglishCandidate.score < 0.88,
      notes: [
        hasCrossLingual
          ? `Hinglish-aware source match (${Math.round(hinglishCandidate.score * 100)}% alignment). Verify exact client nuance.`
          : `Fuzzy phrase match (${Math.round(hinglishCandidate.score * 100)}% similarity). Human review advised.`,
      ],
      matchedTokens: hinglishCandidate.matchedTokens,
    };
  }

  // Tier E: NO_RELIABLE_MATCH
  return {
    proposedQuote: trimmedQuote,
    method: 'NO_RELIABLE_MATCH',
    verified: false,
    similarity: hinglishCandidate ? hinglishCandidate.score : typoCandidate ? typoCandidate.score : 0,
    matchedText: null,
    startIndex: null,
    endIndex: null,
    polarityConflict: false,
    reviewRequired: true,
    notes: [
      'Proposed quote could not be reliably matched in the original request. Blocked from automatic confirmation.',
    ],
    matchedTokens: [],
  };
}
