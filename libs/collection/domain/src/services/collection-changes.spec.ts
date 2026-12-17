import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { UserId } from '@owned/shared-kernel';

import type { OwnedBook } from '../entities/owned-book.entity';
import type { WantedBook } from '../entities/wanted-book.entity';
import {
  anotherBook,
  dune,
  duneIllustrated,
  dunePaperback,
  own,
  unidentifiedPaperback,
  want,
} from '../test-support/books';
import { ALREADY_OWNED, type CollectionChange, CollectionChanges } from './collection-changes';

const userId = UserId.generate();
const nothing = { ownedBooks: [], wantedBooks: [] };

function removed({ ownedBooksToRemove, wantedBooksToRemove }: CollectionChange) {
  return { owned: ownedBooksToRemove.length, wanted: wantedBooksToRemove.length };
}

function assertIsChange<Entry extends OwnedBook | WantedBook>(
  change: CollectionChange<Entry> | typeof ALREADY_OWNED,
): asserts change is CollectionChange<Entry> {
  assert.notEqual(change, ALREADY_OWNED);
}

describe('Owning a book', () => {
  test('adds it when it is new', () => {
    const change = CollectionChanges.owning(userId, dunePaperback, nothing);

    assertIsChange(change);
    assert.ok(change.isNew);
    assert.ok(change.entry.reference.isEqualTo(dunePaperback));
    assert.deepEqual(removed(change), { owned: 0, wanted: 0 });
  });

  test('keeps the same entry when it is already there', () => {
    const owned = own(dunePaperback);
    const change = CollectionChanges.owning(userId, dunePaperback, {
      ownedBooks: [owned],
      wantedBooks: [],
    });

    assertIsChange(change);
    assert.equal(change.isNew, false);
    assert.equal(change.entry, owned);
  });

  test('replaces the entries it completes, and fulfils the wishes', () => {
    const change = CollectionChanges.owning(userId, dunePaperback, {
      ownedBooks: [own(dune), own(unidentifiedPaperback), own(duneIllustrated)],
      wantedBooks: [want(dune), want(dunePaperback), want(duneIllustrated)],
    });

    assertIsChange(change);
    assert.deepEqual(removed(change), { owned: 2, wanted: 2 });
  });

  test('is not needed without an edition when one is already owned', () => {
    assert.equal(
      CollectionChanges.owning(userId, dune, {
        ownedBooks: [own(duneIllustrated)],
        wantedBooks: [],
      }),
      ALREADY_OWNED,
    );
  });
});

describe('Wanting a book', () => {
  test('adds it when it is not owned', () => {
    const change = CollectionChanges.wanting(userId, dune, {
      ownedBooks: [],
      wantedBooks: [want(anotherBook)],
    });

    assertIsChange(change);
    assert.ok(change.isNew);
    assert.deepEqual(removed(change), { owned: 0, wanted: 0 });
  });

  test('is not needed when an owned book fulfils it', () => {
    const owned = { ownedBooks: [own(dunePaperback)], wantedBooks: [] };

    assert.equal(CollectionChanges.wanting(userId, dune, owned), ALREADY_OWNED);
    assert.equal(CollectionChanges.wanting(userId, dunePaperback, owned), ALREADY_OWNED);
    assertIsChange(CollectionChanges.wanting(userId, duneIllustrated, owned));
  });

  test('replaces the wish kept with just its ISBN once the book is known', () => {
    const pending = want(unidentifiedPaperback);
    const change = CollectionChanges.wanting(userId, dunePaperback, {
      ownedBooks: [],
      wantedBooks: [pending, want(dune)],
    });

    assertIsChange(change);
    assert.deepEqual(change.wantedBooksToRemove, [pending]);
  });
});
