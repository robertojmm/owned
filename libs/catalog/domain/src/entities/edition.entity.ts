import type { Nullish } from '@owned/custom-types';
import { Entity, invariant } from '@owned/domain-driven-design-domain';
import type { BookId, Isbn } from '@owned/shared-kernel';

import { cleanText } from '../services/clean-text';

export interface EditionDetails {
  title: string;
  subtitle?: Nullish<string>;
  publisher?: Nullish<string>;
  publishedYear?: Nullish<number>;
  language?: Nullish<string>;
  coverUrl?: Nullish<string>;
  isCoverBorrowed?: Nullish<boolean>;
}

export class Edition extends Entity<Isbn> {
  readonly title: string;
  readonly subtitle: Nullish<string>;
  readonly publisher: Nullish<string>;
  readonly publishedYear: Nullish<number>;
  readonly language: Nullish<string>;
  readonly coverUrl: Nullish<string>;
  readonly isCoverBorrowed: boolean;

  constructor(
    isbn: Isbn,
    readonly bookId: BookId,
    details: EditionDetails,
  ) {
    super(isbn);

    const title = cleanText(details.title);
    invariant('An edition needs a title', title);
    invariant(
      `Invalid publication year: '${details.publishedYear}'`,
      details.publishedYear === undefined || Number.isSafeInteger(details.publishedYear),
    );

    this.title = title;
    this.subtitle = cleanText(details.subtitle);
    this.publisher = cleanText(details.publisher);
    this.publishedYear = details.publishedYear;
    this.language = cleanText(details.language)?.toLowerCase();
    this.coverUrl = cleanText(details.coverUrl);
    this.isCoverBorrowed = this.coverUrl !== undefined && details.isCoverBorrowed === true;
  }

  get isbn(): Isbn {
    return this.id;
  }
}
