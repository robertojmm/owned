import type { Nullish } from '@owned/custom-types';
import { invariant, ValueObject } from '@owned/domain-driven-design-domain';
import type { BookId, Isbn } from '@owned/shared-kernel';

interface BookReferenceProps {
  bookId?: Nullish<BookId>;
  isbn?: Nullish<Isbn>;
}

export class BookReference extends ValueObject<BookReferenceProps> {
  constructor({ bookId, isbn }: BookReferenceProps) {
    super({ bookId, isbn });

    invariant('A book reference needs a book id or an ISBN', bookId || isbn);
  }

  get isIdentified(): boolean {
    return this.props.bookId !== undefined;
  }

  get hasEdition(): boolean {
    return this.props.isbn !== undefined;
  }

  isEqualTo(other: BookReference): boolean {
    const { bookId, isbn } = this.toPrimitives();
    const others = other.toPrimitives();

    return bookId === others.bookId && isbn === others.isbn;
  }

  isSameEditionAs(other: BookReference): boolean {
    const { isbn } = this.props;

    return isbn !== undefined && other.props.isbn !== undefined && isbn.isEqualTo(other.props.isbn);
  }

  isSameBookAs(other: BookReference): boolean {
    const { bookId } = this.props;

    return (
      this.isSameEditionAs(other) ||
      (bookId !== undefined &&
        other.props.bookId !== undefined &&
        bookId.isEqualTo(other.props.bookId))
    );
  }

  toPrimitives() {
    return {
      bookId: this.props.bookId?.toPrimitives(),
      isbn: this.props.isbn?.toPrimitives(),
    };
  }
}
