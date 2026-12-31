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
    label: 'Bakery Website Request',
    projectLabel: 'Artisan Bakery Site',
    domain: 'Website',
    contextNote: 'Initial client email',
    tag: 'Vague + Exclusion',
    summary: 'Contains vague adjectives ("modern", "attractive", "professional", "ASAP") alongside an explicit payment exclusion.',
    requestText:
      "Hi, I need a modern website for my bakery. It should look attractive and professional. Include our menu, contact details and a contact form. I need it ASAP. Don't include online payments for now.",
  },
  {
    id: 'ecommerce-store',
    label: 'E-commerce Online Store',
    projectLabel: 'Artisan Bakery Storefront',
    domain: 'E-commerce',
    contextNote: 'Direct founder inquiry',
    tag: 'E-commerce + Conditional',
    summary: 'Product catalog and cart requested with conditional payment/shipping decisions and missing inventory details.',
    requestText:
      'We want an online e-commerce store to sell custom cakes and gift boxes with shopping cart and checkout. Include product categories and COD option. Add live delivery tracking only if the budget allows, and maybe loyalty rewards in Phase 2.',
  },
  {
    id: 'contradictory-payments',
    label: 'Contradictory Scope',
    projectLabel: 'Boutique Storefront',
    domain: 'Web Application',
    contextNote: 'Forwarded client message',
    tag: 'Contradiction',
    summary: 'Asks for five pages and online payments upfront, then contradicts both later in the message.',
    requestText:
      'Build a five-page website with an inquiry form and include online payments for bookings. Actually the homepage and two additional pages are sufficient, and we do not want any payment functionality right now. Maybe add user login later.',
  },
  {
    id: 'hinglish-client',
    label: 'Hinglish WhatsApp Brief',
    projectLabel: 'Kirana Delivery App',
    domain: 'Mobile Application',
    contextNote: 'WhatsApp voice note transcript',
    tag: 'Hinglish + Future Scope',
    summary: 'Informal Hindi-English mix with deferral ("baad me") and urgency ("jaldi").',
    requestText:
      'Humein ek simple sa mobile app banwana hai apne grocery dukaan ke liye. Product list aur WhatsApp order button hona chahiye. Payment abhi nahi chahiye, baad me add kar denge if customers ask. Budget tight hai aur app jaldi chahiye.',
  },
  {
    id: 'clear-spec-saas',
    label: 'Clearly Specified Site',
    projectLabel: 'MetricFlow Marketing Site',
    domain: 'Website',
    contextNote: 'Scoping call summary',
    tag: 'Mostly Confirmed',
    summary: 'Explicit page count, stack, asset responsibility, acceptance benchmark, and target date.',
    requestText:
      'We need a 4-page B2B website (Home, Product, Pricing, Contact) built in Next.js and deployed on Vercel by 2027-02-15. Our marketing team will supply all copy and logos by Jan 20. Contact form must submit to our webhook. Site must score 90+ on Lighthouse mobile performance.',
  },
  {
    id: 'uiux-ambiguous',
    label: 'UI/UX Redesign Brief',
    projectLabel: 'SaaS Analytics UI',
    domain: 'UI/UX',
    contextNote: 'Design inquiry email',
    tag: 'Typo + Unclear Scope',
    summary: 'Includes spelling errors ("dashbaord", "wireframs"), subjective wording, and missing handoff specs.',
    requestText:
      'Need a sleek, intuitive Figma dashbaord redesign and interactive wireframs for our analytics tool. Should feel fast and easy to use. Please share draft asap.',
  },
];
