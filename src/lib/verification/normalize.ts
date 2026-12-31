export interface IndexedNormalizedText {
  normalized: string;
  /** Maps each character index in `normalized` back to its start index in the original string */
  indexMap: number[];
}

export interface SourceToken {
  raw: string;
  lower: string;
  alpha: string;
  start: number;
  end: number;
}

const CHAR_REPLACEMENTS: Record<string, string> = {
  '‘': "'",
  '’': "'",
  '‚': "'",
  '“': '"',
  '”': '"',
  '„': '"',
  '—': '-',
  '–': '-',
  '−': '-',
  '\u00A0': ' ',
};

export function normalizeChar(ch: string): string {
  const mapped = CHAR_REPLACEMENTS[ch] ?? ch;
  return mapped.toLowerCase();
}

/**
 * Normalizes whitespace, case, smart quotes, and dashes while preserving exact character-level
 * offsets back into `originalText`.
 */
export function buildNormalizedWithMap(
  originalText: string,
  stripPunctuation: boolean
): IndexedNormalizedText {
  let normalized = '';
  const indexMap: number[] = [];
  let pendingSpaceIndex: number | null = null;

  for (let i = 0; i < originalText.length; i++) {
    const rawCh = originalText[i];
    const ch = normalizeChar(rawCh);

    if (/\s/.test(ch)) {
      if (normalized.length > 0 && pendingSpaceIndex === null) {
        pendingSpaceIndex = i;
      }
      continue;
    }

    if (stripPunctuation && !/[\p{L}\p{N}]/u.test(ch)) {
      // Treat hyphens/slashes separating words as a word boundary space
      if ((ch === '-' || ch === '/' || ch === '_') && normalized.length > 0 && pendingSpaceIndex === null) {
        pendingSpaceIndex = i;
      }
      continue;
    }

    if (pendingSpaceIndex !== null) {
      normalized += ' ';
      indexMap.push(pendingSpaceIndex);
      pendingSpaceIndex = null;
    }

    // Handle multi-char lowercasing cleanly
    for (const c of ch) {
      normalized += c;
      indexMap.push(i);
    }
  }

  return { normalized, indexMap };
}

export function normalizePhrase(text: string, stripPunctuation: boolean): string {
  return buildNormalizedWithMap(text, stripPunctuation).normalized;
}

export function tokenizeWithOffsets(text: string): SourceToken[] {
  const tokens: SourceToken[] = [];
  const tokenRegex = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(text)) !== null) {
    const raw = match[0];
    const lower = raw
      .split('')
      .map((c) => normalizeChar(c))
      .join('');
    const alpha = lower.replace(/[^\p{L}\p{N}]/gu, '');
    if (!alpha) continue;
    tokens.push({
      raw,
      lower,
      alpha,
      start: match.index,
      end: match.index + raw.length,
    });
  }
  return tokens;
}

/**
 * Bidirectional Hinglish / transliteration equivalence clusters.
 * Any two tokens in the same group (or known phrase aliases) are treated as cross-lingual equivalents
 * in the HINGLISH_AWARE matcher, never in EXACT or NORMALISED.
 */
export const HINGLISH_EQUIVALENCE_GROUPS: string[][] = [
  ['chahiye', 'chaiye', 'chahie', 'chaheye', 'need', 'want', 'require', 'required', 'must'],
  ['banwana', 'bnwana', 'banana', 'banao', 'banado', 'karwana', 'krwana', 'build', 'create', 'make', 'develop'],
  ['nahi', 'nhi', 'nahee', 'mat', 'no', 'not', 'dont', 'donot', 'skip', 'exclude', 'without'],
  ['abhi', 'filhal', 'currently', 'now', 'stage', 'present'],
  ['baad', 'bad', 'aage', 'later', 'future', 'eventually', 'phase2', 'v2'],
  ['jaldi', 'jldi', 'turant', 'asap', 'quick', 'quickly', 'urgent', 'urgently', 'fast'],
  ['sasta', 'kam', 'affordable', 'cheap', 'low', 'small', 'tight', 'budget'],
  ['badiya', 'badhiya', 'accha', 'achha', 'sundar', 'mast', 'attractive', 'good', 'nice', 'clean', 'modern'],
  ['din', 'dino', 'day', 'days'],
  ['hafta', 'hafte', 'week', 'weeks'],
  ['mahina', 'mahine', 'month', 'months'],
  ['dukaan', 'dukan', 'shop', 'store', 'grocery', 'kirana'],
  ['grahak', 'customer', 'customers', 'user', 'users', 'client'],
  ['paise', 'paisa', 'bhugtan', 'payment', 'payments', 'pay', 'checkout'],
  ['kharcha', 'daam', 'rate', 'cost', 'price', 'budget'],
  ['hona', 'lagana', 'daalna', 'include', 'add', 'have'],
  ['shuru', 'chalu', 'launch', 'start', 'live'],
  ['kal', 'tomorrow'],
  ['parso', 'dayafter'],
  ['bas', 'sirf', 'only', 'just'],
  ['shayad', 'maybe', 'might', 'optional'],
  ['humein', 'hume', 'humko', 'mujhe', 'mere', 'hamare', 'we', 'our', 'my', 'i'],
  ['aur', 'and'],
  ['ke', 'liye', 'for'],
  ['me', 'mein', 'in', 'within'],
  ['ek', 'one', 'a'],
  ['do', 'two'],
  ['teen', 'three'],
  ['char', 'four'],
  ['paanch', 'panch', 'five'],
];

const HINGLISH_GROUP_LOOKUP = new Map<string, Set<number>>();
HINGLISH_EQUIVALENCE_GROUPS.forEach((group, groupIdx) => {
  for (const term of group) {
    const existing = HINGLISH_GROUP_LOOKUP.get(term) ?? new Set<number>();
    existing.add(groupIdx);
    HINGLISH_GROUP_LOOKUP.set(term, existing);
  }
});

export function areHinglishEquivalent(tokenA: string, tokenB: string): boolean {
  const a = tokenA.toLowerCase();
  const b = tokenB.toLowerCase();
  if (a === b) return true;
  const groupsA = HINGLISH_GROUP_LOOKUP.get(a);
  const groupsB = HINGLISH_GROUP_LOOKUP.get(b);
  if (!groupsA || !groupsB) return false;
  for (const id of groupsA) {
    if (groupsB.has(id)) return true;
  }
  return false;
}

export function isHinglishToken(token: string): boolean {
  const t = token.toLowerCase();
  return [
    'chahiye',
    'chaiye',
    'chahie',
    'banwana',
    'bnwana',
    'banana',
    'banao',
    'karwana',
    'nahi',
    'nhi',
    'nahee',
    'mat',
    'abhi',
    'filhal',
    'baad',
    'aage',
    'jaldi',
    'jldi',
    'turant',
    'sasta',
    'badiya',
    'badhiya',
    'accha',
    'achha',
    'sundar',
    'mast',
    'din',
    'dino',
    'hafta',
    'hafte',
    'mahina',
    'mahine',
    'dukaan',
    'dukan',
    'kirana',
    'grahak',
    'paise',
    'bhugtan',
    'kharcha',
    'hona',
    'lagana',
    'daalna',
    'shuru',
    'chalu',
    'kal',
    'parso',
    'sirf',
    'shayad',
    'humein',
    'hume',
    'humko',
    'mujhe',
    'mere',
    'hamare',
    'aur',
    'liye',
    'mein',
    'ek',
    'paanch',
    'panch',
  ].includes(t);
}
