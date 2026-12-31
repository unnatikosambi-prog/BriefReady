import type { ProjectDomain } from './types';

export interface SampleRequestPreset {
  id: string;
  shortLabel: string;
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
    shortLabel: 'Website',
    label: 'Bakery Website Request',
    projectLabel: 'Artisan Bakery Site',
    domain: 'Website',
    contextNote: 'Initial client email',
    tag: 'Website · Vague + Exclusion',
    summary:
      'Subjective design terms ("modern", "attractive", "professional"), urgent "ASAP", and an explicit payment exclusion.',
    requestText:
      "Hi, I need a modern website for my bakery. It should look attractive and professional. Include our menu, contact details and a contact form. I need it ASAP. Don't include online payments for now.",
  },
  {
    id: 'ecommerce-store',
    shortLabel: 'E-commerce',
    label: 'E-commerce Online Store',
    projectLabel: 'Artisan Bakery Storefront',
    domain: 'E-commerce',
    contextNote: 'Direct founder inquiry',
    tag: 'E-commerce · Conditional',
    summary:
      'Online catalog and cart requested with conditional tracking ("if budget allows") and Phase 2 rewards.',
    requestText:
      'We want an online e-commerce store to sell custom cakes and gift boxes with shopping cart and checkout. Include product categories and COD option. Add live delivery tracking only if the budget allows, and maybe loyalty rewards in Phase 2.',
  },
  {
    id: 'mobile-app',
    shortLabel: 'Mobile app',
    label: 'Mobile App Request',
    projectLabel: 'Clinic Patient App',
    domain: 'Mobile Application',
    contextNote: 'Discovery chat message',
    tag: 'Mobile · Missing Platforms',
    summary:
      'Requests appointment booking and alerts without specifying iOS/Android platforms, login roles, or launch timeline.',
    requestText:
      'We need a mobile app for our clinic so patients can book appointments and get reminder alerts. Keep it clean and easy to use, and maybe add tele-consultation video calls later.',
  },
  {
    id: 'contradictory-payments',
    shortLabel: 'Contradictory',
    label: 'Contradictory Scope',
    projectLabel: 'Boutique Storefront',
    domain: 'Web Application',
    contextNote: 'Forwarded client message',
    tag: 'Contradiction · 5 vs 3 pages',
    summary:
      'Conflicts between including vs. skipping payments and five pages vs. homepage + two additional pages.',
    requestText:
      'Build a five-page website with an inquiry form and include online payments for bookings. Actually the homepage and two additional pages are sufficient, and we do not want any payment functionality right now. Maybe add user login later.',
  },
  {
    id: 'hinglish-typos',
    shortLabel: 'Typos / Hinglish',
    label: 'Informal Hinglish & Typos Brief',
    projectLabel: 'Kirana Delivery App',
    domain: 'Mobile Application',
    contextNote: 'WhatsApp voice note transcript',
    tag: 'Typos + Hinglish + Future',
    summary:
      'Informal Hindi-English mix with spelling mistakes ("prodcut", "dashbord"), payment deferral, and tight budget.',
    requestText:
      'Humein ek simple sa mobile app banwana hai apne grocery dukaan ke liye. Prodcut list, dashbord aur WhatsApp order button hona chahiye. Payment abhi nahi chahiye, baad me add kar denge if customers ask. Budget tight hai aur app jaldi chahiye.',
  },
];
