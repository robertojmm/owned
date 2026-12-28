import {
  ALREADY_OWNED,
  BookReference,
  CollectionChanges,
  Formats,
  OwnedBook,
  WantedBook,
} from '@owned/collection-domain';
import { Uuid } from '@owned/domain-driven-design-domain';
import { Hlc, isReadingChange } from '@owned/sync-protocol';

import type { DeviceChange, EntryDeviceChange } from '../device/device-database';
import { findEntries, findOnShelves, type Shelves } from './check-shelves';
import type { Format, ShelfBook, ShelfEntry } from './types';

const CHANGES = { owned: CollectionChanges.owning, wanted: CollectionChanges.wanting };

export function applyChanges(shelves: Shelves, changes: readonly DeviceChange[]): Shelves {
  return changes
    .filter(change => !isReadingChange(change))
    .filter(({ status }) => status !== 'rejected')
    .reduce((current, change) => applyChange(current, change, shelves), shelves);
}

function applyChange(shelves: Shelves, change: EntryDeviceChange, saved: Shelves): Shelves {
  const isbn = change.isbn ?? undefined;
  const bookId = change.bookId ?? findOnShelves(shelves, { isbn })?.bookId;
  const reference = BookReference.fromPrimitives({ bookId, isbn });
  const owned = findEntries(shelves.owned, { bookId, isbn });
  const wanted = findEntries(shelves.wanted, { bookId, isbn });

  if (change.type === 'remove') {
    const isRemoved = (entry: { bookId?: string; isbn?: string }) =>
      BookReference.fromPrimitives(entry).key === reference.key;
    const removed = { owned, wanted }[change.list].filter(isRemoved);

    return {
      ...shelves,
      [change.list]: without(
        shelves[change.list],
        removed.map(({ id }) => id),
      ),
    };
  }

  const kept = owned.find(entry => BookReference.fromPrimitives(entry).key === reference.key);

  if (change.list === 'owned' && change.formats && kept) {
    return {
      ...shelves,
      owned: keptIn(shelves.owned, kept.id, Formats.fromPrimitives(change.formats).toPrimitives()),
    };
  }

  const result = CHANGES[change.list](reference, {
    ownedBooks: owned.map(
      ({ id, ...entry }) => new OwnedBook(Uuid.fromString(id), BookReference.fromPrimitives(entry)),
    ),
    wantedBooks: wanted.map(
      ({ id, ...entry }) =>
        new WantedBook(Uuid.fromString(id), BookReference.fromPrimitives(entry)),
    ),
  });

  if (result === ALREADY_OWNED) {
    return shelves;
  }

  const toIds = (entries: readonly (OwnedBook | WantedBook)[]) =>
    entries.map(({ id }) => id.toPrimitives());
  const left = {
    owned: without(shelves.owned, toIds(result.ownedBooksToRemove)),
    wanted: without(shelves.wanted, toIds(result.wantedBooksToRemove)),
  };

  if (!result.hasChanged) {
    return left;
  }

  const completedId = toIds([result.entry])[0];
  const isCompleted = { owned, wanted }[change.list].some(({ id }) => id === completedId);

  return {
    ...left,
    [change.list]: withEntry(without(left[change.list], [completedId]), change, {
      bookId,
      known: findOnShelves(saved, { bookId, isbn }),
      entry: {
        id: isCompleted ? completedId : change.id,
        isbn,
        ...(change.list === 'owned' &&
          change.formats && { formats: Formats.fromPrimitives(change.formats).toPrimitives() }),
      },
    }),
  };
}

function withEntry(
  books: readonly ShelfBook[],
  { book, hlc }: EntryDeviceChange,
  { bookId, known, entry }: { bookId?: string; known?: ShelfBook; entry: ShelfEntry },
): ShelfBook[] {
  const current = bookId && books.find(other => other.bookId === bookId);
  const { publisher, publishedYear, ...details } = book ?? {};
  const added = known?.entries.find(({ isbn }) => isbn === entry.isbn) ?? {
    publisher,
    publishedYear,
  };
  const addedAt = new Date(Hlc.fromString(hlc).time).toISOString();

  return current
    ? [
        { ...current, addedAt, entries: [{ ...added, ...entry }, ...current.entries] },
        ...books.filter(other => other !== current),
      ]
    : [
        {
          authors: [],
          isManual: false,
          ...details,
          ...known,
          bookId,
          addedAt,
          entries: [{ ...added, ...entry }],
        },
        ...books,
      ];
}

function keptIn(
  books: readonly ShelfBook[],
  id: string,
  formats: readonly Format[],
): readonly ShelfBook[] {
  return books.map(book =>
    book.entries.some(entry => entry.id === id)
      ? {
          ...book,
          entries: book.entries.map(entry =>
            entry.id === id ? { ...entry, formats: [...formats] } : entry,
          ),
        }
      : book,
  );
}

function without(books: readonly ShelfBook[], ids: readonly string[]): readonly ShelfBook[] {
  if (ids.length === 0) {
    return books;
  }

  return books.flatMap(book => {
    const entries = book.entries.filter(({ id }) => !ids.includes(id));

    return entries.length === book.entries.length
      ? [book]
      : entries.length > 0
        ? [{ ...book, entries }]
        : [];
  });
}
