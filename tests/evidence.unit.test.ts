import { describe, expect, it } from 'vitest';
import { verifyEvidenceQuote } from '@/lib/verification/evidence';
import { runPreAnalysis } from '@/lib/preanalysis/engine';

describe('Evidence Verification Engine (Improvement A)', () => {
  it('detects EXACT verbatim matches with exact character offsets', () => {
    const source = 'We need a bakery website. Include a contact form and menu showcase.';
    const res = verifyEvidenceQuote(source, 'Include a contact form');

    expect(res.verified).toBe(true);
    expect(res.method).toBe('EXACT');
    expect(res.similarity).toBe(1);
    expect(res.matchedText).toBe('Include a contact form');
    expect(source.slice(res.startIndex!, res.endIndex!)).toBe('Include a contact form');
    expect(res.reviewRequired).toBe(false);
  });

  it('detects NORMALISED matches across case, smart quotes, dashes, and spacing', () => {
    const source = 'Need a “Clean”—responsive   Contact Form! Also add Menu.';
    const res = verifyEvidenceQuote(source, 'clean - responsive contact form');

    expect(res.verified).toBe(true);
    expect(res.method).toBe('NORMALISED');
    expect(res.similarity).toBeGreaterThanOrEqual(0.95);
    expect(res.matchedText).toContain('Clean');
    expect(res.matchedText).toContain('Contact Form');
    expect(source.slice(res.startIndex!, res.endIndex!)).toBe(res.matchedText);
  });

  it('detects TYPO_TOLERANT matches for misspelled source text and surfaces review when uncertain', () => {
    const source = 'We need an ecomerce websiet with a contcat form for costumers.';
    const res = verifyEvidenceQuote(source, 'ecommerce website with a contact form');

    expect(res.verified).toBe(true);
    expect(res.method).toBe('TYPO_TOLERANT');
    expect(res.similarity).toBeGreaterThanOrEqual(0.72);
    expect(res.matchedText).toBe('ecomerce websiet with a contcat form');
    expect(source.slice(res.startIndex!, res.endIndex!)).toBe(res.matchedText);
  });

  it('detects HINGLISH_AWARE matches between Hinglish source wording and English-assisted phrases', () => {
    const source =
      'Humein ek simple sa website banwana hai aur payment abhi nahi chahiye, baad me dekh lenge.';
    const res = verifyEvidenceQuote(source, 'do not need payment right now');

    expect(res.verified).toBe(true);
    expect(res.method).toBe('HINGLISH_AWARE');
    expect(res.reviewRequired).toBe(true);
    expect(res.matchedText?.toLowerCase()).toContain('payment');
    expect(res.matchedText?.toLowerCase()).toContain('nahi');
  });

  it('rejects fabricated or semantically unsupported AI quotes with NO_RELIABLE_MATCH', () => {
    const source = 'Build a clean bakery site with our menu and opening hours.';
    const res = verifyEvidenceQuote(source, 'Integrate Stripe subscription billing and user portal');

    expect(res.verified).toBe(false);
    expect(res.method).toBe('NO_RELIABLE_MATCH');
    expect(res.matchedText).toBeNull();
    expect(res.startIndex).toBeNull();
    expect(res.reviewRequired).toBe(true);
  });

  it('evaluates vague terms with surrounding context rather than treating every hit as unqualified', () => {
    const qualified = runPreAnalysis(
      'We need a simple 3-page static site (Home, Services, Contact) with fast loading under 1.5s on mobile.'
    );
    const simpleHit = qualified.vagueTerms.find((v) => v.canonical === 'simple');
    const fastHit = qualified.vagueTerms.find((v) => v.canonical === 'fast');
    expect(simpleHit?.contextualized).toBe(true);
    expect(fastHit?.contextualized).toBe(true);

    const unqualified = runPreAnalysis('Build a modern, simple site and launch fast ASAP.');
    expect(unqualified.summary.unclarifiedVagueCount).toBeGreaterThanOrEqual(4);
  });
});
