export function readingsKey(userId: string) {
  return ['reading', userId, 'books'] as const;
}
