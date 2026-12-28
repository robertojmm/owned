import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Uuid } from '@owned/domain-driven-design-domain';

import { OwnedBook } from '../entities/owned-book.entity';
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
import { Formats } from '../value-objects/formats.value-object';
import { ALREADY_OWNED, type CollectionChange, CollectionChanges } from './collection-changes';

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
    const change = CollectionChanges.owning(dunePaperback, nothing);

    assertIsChange(change);
    assert.ok(change.hasChanged);
    assert.ok(change.entry.reference.isEqualTo(dunePaperback));
    assert.deepEqual(removed(change), { owned: 0, wanted: 0 });
  });

  test('keeps the same entry when it is already there', () => {
    const owned = own(dunePaperback);
    const change = CollectionChanges.owning(dunePaperback, {
      ownedBooks: [owned],
      wantedBooks: [],
    });

    assertIsChange(change);
    assert.equal(change.hasChanged, false);
    assert.equal(change.entry, owned);
  });

  test('keeps a new book in the formats given, or in paper', () => {
    const inEbook = CollectionChanges.owning(
      dunePaperback,
      nothing,
      undefined,
      Formats.fromPrimitives(['ebook']),
    );
    const inPaper = CollectionChanges.owning(dunePaperback, nothing);

    assertIsChange(inEbook);
    assertIsChange(inPaper);
    assert.deepEqual(inEbook.entry.formats.toPrimitives(), ['ebook']);
    assert.deepEqual(inPaper.entry.formats.toPrimitives(), ['paper']);
  });

  test('changes the formats of the entry that is already there', () => {
    const owned = own(dunePaperback);
    const both = Formats.fromPrimitives(['paper', 'ebook']);
    const change = CollectionChanges.owning(
      dunePaperback,
      { ownedBooks: [owned], wantedBooks: [] },
      undefined,
      both,
    );

    assertIsChange(change);
    assert.ok(change.hasChanged);
    assert.ok(change.entry.id.isEqualTo(owned.id));
    assert.deepEqual(change.entry.formats.toPrimitives(), ['paper', 'ebook']);
  });

  test('leaves the entry unchanged when its formats are the same', () => {
    const owned = own(dunePaperback);
    const change = CollectionChanges.owning(
      dunePaperback,
      { ownedBooks: [owned], wantedBooks: [] },
      undefined,
      Formats.paper(),
    );

    assertIsChange(change);
    assert.equal(change.hasChanged, false);
  });

  test('completes the entry of its edition, which stays the same', () => {
    const pending = new OwnedBook(Uuid.generate(), unidentifiedPaperback, { title: 'Dune' });
    const change = CollectionChanges.owning(dunePaperback, {
      ownedBooks: [pending],
      wantedBooks: [],
    });

    assertIsChange(change);
    assert.ok(change.hasChanged);
    assert.ok(change.entry.isEqualTo(pending));
    assert.ok(change.entry.reference.isEqualTo(dunePaperback));
    assert.deepEqual(change.entry.label, { title: 'Dune' });
    assert.deepEqual(removed(change), { owned: 0, wanted: 0 });
  });

  test('does not forget the book of an entry when only its ISBN is given', () => {
    const owned = own(dunePaperback);
    const change = CollectionChanges.owning(unidentifiedPaperback, {
      ownedBooks: [owned],
      wantedBooks: [],
    });

    assertIsChange(change);
    assert.equal(change.hasChanged, false);
    assert.equal(change.entry, owned);
  });

  test('replaces the one kept without its edition, and fulfils the wishes', () => {
    const change = CollectionChanges.owning(dunePaperback, {
      ownedBooks: [own(dune), own(duneIllustrated)],
      wantedBooks: [want(dune), want(dunePaperback), want(duneIllustrated)],
    });

    assertIsChange(change);
    assert.deepEqual(removed(change), { owned: 1, wanted: 2 });
  });

  test('is not needed without an edition when one is already owned', () => {
    assert.equal(
      CollectionChanges.owning(dune, {
        ownedBooks: [own(duneIllustrated)],
        wantedBooks: [],
      }),
      ALREADY_OWNED,
    );
  });
});

describe('Wanting a book', () => {
  test('adds it when it is not owned', () => {
    const change = CollectionChanges.wanting(dune, {
      ownedBooks: [],
      wantedBooks: [want(anotherBook)],
    });

    assertIsChange(change);
    assert.ok(change.hasChanged);
    assert.deepEqual(removed(change), { owned: 0, wanted: 0 });
  });

  test('is not needed when an owned book fulfils it', () => {
    const owned = { ownedBooks: [own(dunePaperback)], wantedBooks: [] };

    assert.equal(CollectionChanges.wanting(dune, owned), ALREADY_OWNED);
    assert.equal(CollectionChanges.wanting(dunePaperback, owned), ALREADY_OWNED);
    assertIsChange(CollectionChanges.wanting(duneIllustrated, owned));
  });

  test('completes the wish kept with just its ISBN once the book is known', () => {
    const pending = want(unidentifiedPaperback);
    const change = CollectionChanges.wanting(dunePaperback, {
      ownedBooks: [],
      wantedBooks: [pending, want(dune)],
    });

    assertIsChange(change);
    assert.ok(change.hasChanged);
    assert.ok(change.entry.isEqualTo(pending));
    assert.ok(change.entry.reference.isEqualTo(dunePaperback));
    assert.deepEqual(removed(change), { owned: 0, wanted: 0 });
  });
});
