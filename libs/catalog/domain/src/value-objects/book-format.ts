import type { Nullish } from '@owned/custom-types';

export const BOOK_FORMATS = ['hardcover', 'paperback', 'pocket', 'ebook', 'audiobook'] as const;

export type BookFormat = (typeof BOOK_FORMATS)[number];

const PATTERNS: [BookFormat, RegExp][] = [
  ['audiobook', /audio|cd\b|mp3/],
  ['ebook', /e-?book|electr[oó]ni|kindle|epub|digital/],
  ['pocket', /mass[ -]market|pocket|bolsillo|poche/],
  ['hardcover', /hard ?(cover|back|bound)|tapa dura|carton[eé]|reli[eé]|gebunden/],
  ['paperback', /paper ?back|soft ?(cover|back)|tapa blanda|r[uú]stica|broch[eé]|taschenbuch/],
];

export function toBookFormat(text: Nullish<string>): Nullish<BookFormat> {
  const format = text?.toLowerCase();

  return format ? PATTERNS.find(([, pattern]) => pattern.test(format))?.[0] : undefined;
}

export function isBookFormat(text: Nullish<string>): text is BookFormat {
  return BOOK_FORMATS.includes(text as BookFormat);
}
