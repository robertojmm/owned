import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidReadingProgressException } from '../exceptions/invalid-reading-progress.exception';

export const MAX_BOOK_PAGES = 10_000;

export interface ReadingProgressPrimitives {
  page: number;
  pages: number;
}

export class ReadingProgress extends ValueObject<ReadingProgressPrimitives> {
  static fromPrimitives({ page, pages }: ReadingProgressPrimitives): ReadingProgress {
    if (!Number.isInteger(pages) || pages < 1 || pages > MAX_BOOK_PAGES) {
      throw new InvalidReadingProgressException(`Invalid page count: '${pages}'`);
    }
    if (!Number.isInteger(page) || page < 0 || page > pages) {
      throw new InvalidReadingProgressException(`Invalid page: '${page}' of ${pages}`);
    }

    return new ReadingProgress({ page, pages });
  }

  get percent(): number {
    return Math.floor((this.props.page / this.props.pages) * 100);
  }

  get isAtTheEnd(): boolean {
    return this.props.page === this.props.pages;
  }

  toPrimitives(): ReadingProgressPrimitives {
    return { ...this.props };
  }
}
