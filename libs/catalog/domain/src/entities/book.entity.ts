import { Entity, invariant } from '@owned/domain-driven-design-domain';
import type { BookId } from '@owned/shared-kernel';

import { cleanText } from '../services/clean-text';

export interface BookDetails {
  title: string;
  authors?: readonly string[];
}

export class Book extends Entity<BookId> {
  readonly title: string;
  readonly authors: readonly string[];

  constructor(id: BookId, details: BookDetails) {
    super(id);

    const title = cleanText(details.title);
    invariant('A book needs a title', title);

    this.title = title;
    this.authors = cleanAuthors(details.authors ?? []);
  }
}

function cleanAuthors(authors: readonly string[]): string[] {
  const names = authors.map(cleanText).filter(name => name !== undefined);

  return [...new Set(names)];
}
