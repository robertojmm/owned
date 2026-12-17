import { Uuid } from '@owned/domain-driven-design-domain';

export class BookId extends Uuid {
  declare protected readonly brand: 'book-id';

  static override generate(): BookId {
    return new BookId({ value: Uuid.generate().toPrimitives() });
  }

  static override fromString(value: string): BookId {
    return new BookId({ value: Uuid.fromString(value).toPrimitives() });
  }
}
