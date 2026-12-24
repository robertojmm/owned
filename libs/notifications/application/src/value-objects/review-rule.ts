export const REVIEW_RULES = [
  'spoilers',
  'offensive',
  'spam',
  'off-topic',
  'personal-data',
  'illegal',
] as const;

export type ReviewRule = (typeof REVIEW_RULES)[number];
