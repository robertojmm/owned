import { InvalidIsbnException, Isbn } from '@owned/shared-kernel';

const MIN_TEXT_LENGTH = 2;
const MIN_CODE_LENGTH = 9;
const CODE = /^[\d\s\p{Dash_Punctuation}]+x?$/iu;

export type Search =
  | { type: 'isbn'; isbn: string }
  | { type: 'text'; text: string }
  | { type: 'wrongIsbn' }
  | { type: 'tooShort' };

export function parseSearch(input: string): Search {
  const text = input.trim();
  const isbn = parseIsbn(text);

  if (isbn) {
    return { type: 'isbn', isbn };
  }
  if (CODE.test(text) && text.replace(/[^\dx]/gi, '').length >= MIN_CODE_LENGTH) {
    return { type: 'wrongIsbn' };
  }

  return text.length < MIN_TEXT_LENGTH ? { type: 'tooShort' } : { type: 'text', text };
}

export function parseIsbn(text: string): string | undefined {
  try {
    return Isbn.fromString(text).toPrimitives();
  } catch (error) {
    if (error instanceof InvalidIsbnException) {
      return undefined;
    }

    throw error;
  }
}
