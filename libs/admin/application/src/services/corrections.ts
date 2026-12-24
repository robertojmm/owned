import { cleanText } from '@owned/catalog-domain';

import { InvalidCorrectionException } from '../exceptions/invalid-correction.exception';
import type { BookCorrection, EditionCorrection } from '../ports/catalog-curation';

export interface BookCorrectionInput {
  title: string;
  authors: readonly string[];
}

export interface EditionCorrectionInput {
  title: string;
  subtitle?: string | null;
  publisher?: string | null;
  publishedYear?: number | null;
  language?: string | null;
}

export function toBookCorrection(input: BookCorrectionInput): BookCorrection {
  const title = cleanText(input.title);
  const authors = [...new Set(input.authors.flatMap(author => cleanText(author) ?? []))];

  if (!title || authors.length === 0) {
    throw new InvalidCorrectionException();
  }

  return { title, authors };
}

export function toEditionCorrection(input: EditionCorrectionInput): EditionCorrection {
  const title = cleanText(input.title);

  if (!title) {
    throw new InvalidCorrectionException();
  }

  return {
    title,
    subtitle: cleanText(input.subtitle ?? undefined) ?? null,
    publisher: cleanText(input.publisher ?? undefined) ?? null,
    publishedYear: input.publishedYear ?? null,
    language: cleanText(input.language ?? undefined)?.toLowerCase() ?? null,
  };
}
