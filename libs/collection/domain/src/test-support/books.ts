import { Uuid } from '@owned/domain-driven-design-domain';
import { BookId, Isbn } from '@owned/shared-kernel';

import { OwnedBook } from '../entities/owned-book.entity';
import { WantedBook } from '../entities/wanted-book.entity';
import { BookReference } from '../value-objects/book-reference.value-object';

const DUNE = BookId.generate();
const PAPERBACK = Isbn.fromString('9788468471525');
const ILLUSTRATED = Isbn.fromString('9788491677161');

export const dune = new BookReference({ bookId: DUNE });
export const dunePaperback = new BookReference({ bookId: DUNE, isbn: PAPERBACK });
export const duneIllustrated = new BookReference({ bookId: DUNE, isbn: ILLUSTRATED });
export const unidentifiedPaperback = new BookReference({ isbn: PAPERBACK });
export const anotherBook = new BookReference({
  bookId: BookId.generate(),
  isbn: Isbn.fromString('9788411017008'),
});

export const own = (reference: BookReference) => new OwnedBook(Uuid.generate(), reference);
export const want = (reference: BookReference) => new WantedBook(Uuid.generate(), reference);
