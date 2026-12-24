export const CONTROLLER_NAME = 'Roberto Muñoz de León';
export const CONTACT_EMAIL = 'robertojmunozdeleon@gmail.com';
export const LEGAL_UPDATED_ON = '2026-12-24';

export const REVIEW_RULES = [
  'spoilers',
  'offensive',
  'spam',
  'off-topic',
  'personal-data',
  'illegal',
] as const;

export type ReviewRule = (typeof REVIEW_RULES)[number];

export const PRIVACY_SUMMARY = [
  'account',
  'books',
  'totals',
  'profile',
  'sharing',
  'network',
  'yours',
] as const;
