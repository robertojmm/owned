import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidIsbnException } from '../exceptions/invalid-isbn.exception';

const SEPARATORS = /[\s\p{Dash_Punctuation}]/gu;
const ISBN_10 = /^\d{9}[\dX]$/;
const ISBN_13 = /^97(?:8\d|9[1-9])\d{9}$/;
const ISBN_10_PREFIX = '978';

export class Isbn extends ValueObject<{ value: string }> {
  private constructor(props: { value: string }) {
    super(props);
  }

  static fromString(text: string): Isbn {
    const code = text.replace(SEPARATORS, '').toUpperCase();

    if (ISBN_13.test(code) && hasValidIsbn13CheckDigit(code)) {
      return new Isbn({ value: code });
    }
    if (ISBN_10.test(code) && hasValidIsbn10CheckDigit(code)) {
      return new Isbn({ value: toIsbn13(code) });
    }

    throw new InvalidIsbnException(text);
  }

  isEqualTo(other: Isbn): boolean {
    return this.props.value === other.props.value;
  }

  toPrimitives(): string {
    return this.props.value;
  }
}

function toIsbn13(isbn10: string): string {
  const digits = ISBN_10_PREFIX + isbn10.slice(0, -1);

  return digits + isbn13CheckDigit(digits);
}

function hasValidIsbn13CheckDigit(code: string): boolean {
  return code.endsWith(isbn13CheckDigit(code.slice(0, -1)));
}

function isbn13CheckDigit(digits: string): string {
  const sum = [...digits].reduce(
    (total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3),
    0,
  );

  return String((10 - (sum % 10)) % 10);
}

function hasValidIsbn10CheckDigit(code: string): boolean {
  const sum = [...code].reduce(
    (total, character, index) =>
      total + (character === 'X' ? 10 : Number(character)) * (code.length - index),
    0,
  );

  return sum % 11 === 0;
}
