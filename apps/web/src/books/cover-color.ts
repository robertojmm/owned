const COVER_COLORS = [
  '#c47a35',
  '#9b2226',
  '#33536f',
  '#2f5d62',
  '#6b4f2a',
  '#4a3b5c',
  '#3e5c4a',
  '#7a2e2e',
  '#4a5a2a',
  '#2b3a55',
  '#a0461e',
  '#5a2f2f',
];

export function coverColor(title: string): string {
  let hash = 0;

  for (const character of title) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  }

  return COVER_COLORS[hash % COVER_COLORS.length];
}
