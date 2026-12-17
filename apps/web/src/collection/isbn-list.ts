import { parseIsbn } from '../books/parse-search';

export const MAX_BOOKS_AT_ONCE = 300;

const SEPARATORS = /[\n\r\t,;]+/;
const SPACES = /\s+/;

export interface PastedIsbns {
  isbns: string[];
  invalid: string[];
}

export interface ListChange {
  list: string[];
  added: string[];
  repeated: string[];
  left: string[];
}

export function readPastedIsbns(text: string): PastedIsbns {
  const isbns: string[] = [];
  const invalid: string[] = [];

  for (const piece of text.split(SEPARATORS).map(piece => piece.trim())) {
    if (!piece) {
      continue;
    }

    const whole = parseIsbn(piece);
    const words = whole ? [whole] : piece.split(SPACES).map(parseIsbn);

    if (words.every(isbn => isbn !== undefined)) {
      isbns.push(...words);
    } else {
      invalid.push(piece);
    }
  }

  return { isbns, invalid };
}

export function addToList(list: readonly string[], isbns: readonly string[]): ListChange {
  const change: ListChange = { list: [...list], added: [], repeated: [], left: [] };

  for (const isbn of isbns) {
    if (change.list.includes(isbn)) {
      change.repeated.push(isbn);
    } else if (change.list.length >= MAX_BOOKS_AT_ONCE) {
      change.left.push(isbn);
    } else {
      change.list.unshift(isbn);
      change.added.push(isbn);
    }
  }

  return change;
}
