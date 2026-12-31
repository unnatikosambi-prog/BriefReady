import type { ProjectDomain } from './types';

export interface SampleRequestPreset {
  id: string;
  label: string;
  projectLabel: string;
  domain: ProjectDomain;
  contextNote: string;
  tag: string;
  summary: string;
  requestText: string;
}

export const SAMPLE_REQUESTS: SampleRequestPreset[] = [
  {
    id: 'vague-bakery',
    label: 'Vague Bakery Website',
    projectLabel: 'Artisan Bakery Site',
    domain: 'Website',
    contextNote: 'Initial client email',
    tag: 'Vague + Negation',
    summary: 'Contains vague adjectives ("modern", "simple", "attractive", "ASAP") alongside an explicit payment exclusion.',
    requestText:
      'Need a modern, simple, attractive bakery website live ASAP. Include a contact form and our menu showcase; skip online payments for now. We want it to feel very professional and user-friendly.',
  },
  {
    id: 'contradictory-payments',
    label: 'Contradictory Scope',
    projectLabel: 'Boutique Storefront',
    domain: 'Web Application',
    contextNote: 'Follow-up chat thread',
    tag: 'Contradictions',
    summary: 'Tests conflicting payment instructions, conflicting page counts, and conditional future login.',
    requestText:
      'Build a five-page website with product catalog and include online payments via Razorpay. Actually the homepage and two additional pages are sufficient for launch, and we do not want any payment functionality in v1. Maybe add user login later if customers ask for it. Need hosting setup handled by your team.',
  },
  {
    id: 'hinglish-client',
    label: 'Hinglish WhatsApp Brief',
    projectLabel: 'Kirana Delivery App',
    domain: 'Mobile Application',
    contextNote: 'WhatsApp message',
    tag: 'Hinglish + Future',
    summary: 'Realistic Hindi-English mixed client message with deferred login, low budget tension, and urgent timeline.',
    requestText:
      'Humein ek simple sa Android app banwana hai local grocery dukaan ke liye. Product list aur WhatsApp order button chahiye. Online payment abhi nahi chahiye, baad me dekh lenge. Design badiya aur clean hona chahiye. Budget tight hai isliye sasta rakhna aur 5 din me ready chahiye.',
  },
  {
    id: 'clear-spec-saas',
    label: 'Well-Specified Redesign',
    projectLabel: 'FinOps Marketing Site',
    domain: 'Website',
    contextNote: 'Discovery brief doc',
    tag: 'Mostly Confirmed',
    summary: 'Includes concrete deliverables, page list, content owner, target date, and measurable speed target.',
    requestText:
      'We need a 4-page B2B website (Home, Product, Pricing, Contact) built in Next.js and deployed on Vercel by 2027-02-15. Our marketing team will supply all copy, logos, and brand colors by Jan 20. The Contact page must validate work emails and send submissions to our webhook. Site must score 90+ on Lighthouse mobile performance. No blog or user accounts needed.',
  },
  {
    id: 'uiux-ambiguous',
    label: 'UI/UX Minimal Request',
    projectLabel: 'Health Habit Prototype',
    domain: 'UI/UX',
    contextNote: 'Inbound DM',
    tag: 'Missing Specs',
    summary: 'Tests UI/UX domain checklist surfacing missing fidelity, design system, and handoff decisions.',
    requestText:
      'Create an attractive, easy to use mobile UI design for a daily hydration tracker. Make it scalable for future features and launch fast.',
  },
];
