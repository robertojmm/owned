import type { Nullish } from '@owned/custom-types';
import { Entity, Uuid } from '@owned/domain-driven-design-domain';

import type { BookReference } from '../value-objects/book-reference.value-object';
import { Formats } from '../value-objects/formats.value-object';
import type { BookLabel } from './book-label';

export class OwnedBook extends Entity<Uuid> {
  constructor(
    id: Uuid,
    readonly reference: BookReference,
    readonly label?: Nullish<BookLabel>,
    readonly formats: Formats = Formats.paper(),
  ) {
    super(id);
  }

  static create(
    reference: BookReference,
    label?: Nullish<BookLabel>,
    formats?: Nullish<Formats>,
  ): OwnedBook {
    return new OwnedBook(Uuid.generate(), reference, label, formats ?? Formats.paper());
  }

  identifiedAs(book: BookReference): OwnedBook {
    return this.reference.isIdentifiedBy(book)
      ? new OwnedBook(this.id, book, this.label, this.formats)
      : this;
  }

  keptIn(formats: Nullish<Formats>): OwnedBook {
    return formats && !formats.isEqualTo(this.formats)
      ? new OwnedBook(this.id, this.reference, this.label, formats)
      : this;
  }

  isReplacedBy(book: BookReference): boolean {
    return !this.reference.hasEdition && book.hasEdition && this.reference.isSameBookAs(book);
  }
}
