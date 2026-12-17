import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  anotherBook,
  dune,
  duneIllustrated,
  dunePaperback,
  own,
  unidentifiedPaperback,
  want,
} from '../test-support/books';
import type { BookReference } from '../value-objects/book-reference.value-object';
import { BookChecker, type CheckResult } from './book-checker';

interface Scenario {
  name: string;
  owned?: BookReference[];
  wanted?: BookReference[];
  scanned: BookReference;
  expected: CheckResult;
}

const SCENARIOS: Scenario[] = [
  {
    name: 'owning this very edition',
    owned: [dunePaperback],
    scanned: dunePaperback,
    expected: { ownership: 'this-edition', isWanted: false },
  },
  {
    name: 'owning another edition',
    owned: [dunePaperback],
    scanned: duneIllustrated,
    expected: { ownership: 'another-edition', isWanted: false },
  },
  {
    name: 'owning another edition and wanting this one',
    owned: [dunePaperback],
    wanted: [duneIllustrated],
    scanned: duneIllustrated,
    expected: { ownership: 'another-edition', isWanted: true },
  },
  {
    name: 'wanting the book in any edition',
    wanted: [dune],
    scanned: dunePaperback,
    expected: { ownership: 'not-owned', isWanted: true },
  },
  {
    name: 'neither owning nor wanting it',
    scanned: dunePaperback,
    expected: { ownership: 'not-owned', isWanted: false },
  },
  {
    name: 'owning the book in an unknown edition',
    owned: [dune],
    scanned: dunePaperback,
    expected: { ownership: 'unknown-edition', isWanted: false },
  },
  {
    name: 'wanting this very edition',
    wanted: [duneIllustrated],
    scanned: duneIllustrated,
    expected: { ownership: 'not-owned', isWanted: true },
  },
  {
    name: 'wanting another edition only',
    wanted: [duneIllustrated],
    scanned: dunePaperback,
    expected: { ownership: 'not-owned', isWanted: false },
  },
  {
    name: 'owning and wanting other books only',
    owned: [anotherBook],
    wanted: [anotherBook],
    scanned: dunePaperback,
    expected: { ownership: 'not-owned', isWanted: false },
  },
  {
    name: 'owning several editions, this one among them',
    owned: [dune, duneIllustrated, dunePaperback],
    scanned: dunePaperback,
    expected: { ownership: 'this-edition', isWanted: false },
  },
  {
    name: 'owning another edition and an unknown one, which may be this',
    owned: [duneIllustrated, dune],
    scanned: dunePaperback,
    expected: { ownership: 'unknown-edition', isWanted: false },
  },
  {
    name: 'owning this edition, with the book scanned not identified',
    owned: [dunePaperback],
    scanned: unidentifiedPaperback,
    expected: { ownership: 'this-edition', isWanted: false },
  },
  {
    name: 'still wanting a book that is already owned',
    owned: [dunePaperback],
    wanted: [dune],
    scanned: duneIllustrated,
    expected: { ownership: 'another-edition', isWanted: false },
  },
];

describe('BookChecker', () => {
  for (const { name, owned = [], wanted = [], scanned, expected } of SCENARIOS) {
    test(name, () => {
      const entries = { ownedBooks: owned.map(own), wantedBooks: wanted.map(want) };

      assert.deepEqual(BookChecker.check(scanned, entries), expected);
    });
  }
});
