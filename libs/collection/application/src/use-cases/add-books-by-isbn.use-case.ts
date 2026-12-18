import { ALREADY_OWNED, BookReference, CollectionChanges } from '@owned/collection-domain';
import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';
import { InvalidIsbnException, Isbn, UserId } from '@owned/shared-kernel';

import type { BookDirectory } from '../ports/book-directory';
import type { CollectionRepository } from '../ports/collection.repository';
import type { IdentificationQueue } from '../ports/identification-queue';

export const MAX_BOOKS_AT_ONCE = 300;

export interface AddBooksByIsbnInput {
  userId: string;
  list: 'owned' | 'wanted';
  isbns: string[];
}

type Outcome =
  | { status: 'added' | 'pending'; id: string }
  | { status: 'already-owned' | 'invalid' };

export type AddedBook = Outcome & { isbn: string };

const CHANGES = { owned: CollectionChanges.owning, wanted: CollectionChanges.wanting };

export class AddBooksByIsbnUseCase extends UseCase<AddBooksByIsbnInput, AddedBook[]> {
  constructor(
    private readonly collection: CollectionRepository,
    private readonly directory: BookDirectory,
    private readonly uow: UnitOfWork,
    private readonly identification: IdentificationQueue,
  ) {
    super();
  }

  async execute({ userId, list, isbns }: AddBooksByIsbnInput): Promise<AddedBook[]> {
    const user = UserId.fromString(userId);
    const parsed = isbns.map(parse);
    const unique = [
      ...new Map(parsed.flatMap(isbn => (isbn ? [[isbn.toPrimitives(), isbn]] : []))).values(),
    ];

    const outcomes = await this.uow.run(async () => {
      const bookIds = await this.directory.findBookIds(unique, user);
      const found = new Map<string, Outcome>();

      for (const isbn of unique) {
        const bookId = bookIds.get(isbn.toPrimitives());
        const reference = new BookReference({ bookId, isbn });
        found.set(isbn.toPrimitives(), await this.keep(list, user, reference));
      }

      return found;
    });

    const pending = unique.filter(isbn => outcomes.get(isbn.toPrimitives())?.status === 'pending');

    if (pending.length > 0) {
      await this.identification.request(pending, { delayInSeconds: 0 });
    }

    return isbns.map((isbn, index) => {
      const outcome = parsed[index] && outcomes.get(parsed[index].toPrimitives());

      return { isbn, ...(outcome ?? { status: 'invalid' }) };
    });
  }

  private async keep(
    list: AddBooksByIsbnInput['list'],
    userId: UserId,
    reference: BookReference,
  ): Promise<Outcome> {
    const entries = await this.collection.findByBook(userId, reference);
    const change = CHANGES[list](reference, entries);

    if (change === ALREADY_OWNED) {
      return { status: 'already-owned' };
    }

    const id = await this.collection.apply(userId, change);

    return {
      status: change.entry.reference.isIdentified ? 'added' : 'pending',
      id: id.toPrimitives(),
    };
  }
}

function parse(text: string): Isbn | undefined {
  try {
    return Isbn.fromString(text);
  } catch (error) {
    if (error instanceof InvalidIsbnException) {
      return undefined;
    }

    throw error;
  }
}
