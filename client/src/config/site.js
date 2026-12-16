/**
 * Public site configuration. Business details come from client/.env
 * (VITE_* variables) so they can be changed without touching code.
 */
const e = import.meta.env;

/** Author of the project. */
export const AUTHOR = Object.freeze({ name: 'Parth Badgujar' });

export const SITE = Object.freeze({
  name: 'CareerSaathi',
  tagline: 'Your AI companion from Day 1 to your career',
  company: e.VITE_BUSINESS_NAME || 'CareerSaathi',
  builtBy: AUTHOR.name,
  address: e.VITE_BUSINESS_ADDRESS || '',
  email: e.VITE_CONTACT_EMAIL || '',
  phone: e.VITE_CONTACT_PHONE || '',
  grievanceOfficer: e.VITE_GRIEVANCE_OFFICER || AUTHOR.name,
  url: e.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : ''),
  // Bump when the legal text changes; shown as "Last updated" on each page.
  legalUpdated: '2026-10-01',
  helpline: { name: 'Tele-MANAS', number: '14416', alt: '1-800-891-4416' },
});

export const PUBLIC_NAV = [
  { to: '/#features', label: 'Features' },
  { to: '/solution', label: 'AI solution' },
  { to: '/roadmaps', label: 'Roadmaps' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

/** Who built CareerSaathi. */
export const BUILT_BY = [AUTHOR.name];
