import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  anotherBook,
  dune,
  duneIllustrated,
  dunePaperback,
  unidentifiedPaperback,
} from '../test-support/books';
import { createEntryKey } from './entry-key';

test('an edition is the same entry before and after knowing its book', () => {
  assert.equal(
    createEntryKey('owned', unidentifiedPaperback),
    createEntryKey('owned', dunePaperback),
  );
});

test('keys tell apart books, editions and lists', () => {
  const keys = [
    ...[dune, dunePaperback, duneIllustrated, anotherBook].map(book =>
      createEntryKey('owned', book),
    ),
    createEntryKey('wanted', dunePaperback),
  ];

  assert.equal(new Set(keys).size, keys.length);
});

test('keys are kept on devices and in the database, so their format cannot change', () => {
  const { bookId, isbn } = dunePaperback.toPrimitives();

  assert.equal(createEntryKey('owned', dunePaperback), `owned:isbn:${isbn}`);
  assert.equal(createEntryKey('wanted', dune), `wanted:book:${bookId}`);
});
