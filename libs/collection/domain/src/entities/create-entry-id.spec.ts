import assert from 'node:assert/strict';
import { test } from 'node:test';

import { UserId } from '@owned/shared-kernel';

import { dune, dunePaperback } from '../test-support/books';
import { OwnedBook } from './owned-book.entity';
import { WantedBook } from './wanted-book.entity';

const reader = UserId.generate();

test('the same book of the same reader always has the same id', () => {
  assert.ok(
    OwnedBook.create(reader, dunePaperback).isEqualTo(OwnedBook.create(reader, dunePaperback)),
  );
});

test('ids tell apart readers, editions and lists', () => {
  const ids = [
    OwnedBook.create(reader, dunePaperback),
    OwnedBook.create(reader, dune),
    OwnedBook.create(UserId.generate(), dunePaperback),
    WantedBook.create(reader, dunePaperback),
  ].map(({ id }) => id.toPrimitives());

  assert.equal(new Set(ids).size, ids.length);
});
