import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { PersonalDataView } from '../views/personal-data-view';
import { toCsv } from './personal-data-csv';

const DUNE = { bookId: 'dune', title: 'Dune', authors: ['Frank Herbert'] };
const MESSIAH = { bookId: 'messiah', title: 'Dune Messiah', authors: ['Frank Herbert'] };
const HOBBIT = { bookId: 'hobbit', title: 'The Hobbit', authors: ['J. R. R. Tolkien'] };

function entry(book: { bookId: string; title: string; authors: string[] }, isbn: string) {
  return {
    ...book,
    isbn,
    editionTitle: null,
    publisher: null,
    publishedYear: null,
    isAddedByHand: false,
    addedAt: '2026-03-04T10:00:00.000Z',
  };
}

const DATA: PersonalDataView = {
  exportedAt: '2026-12-22T10:00:00.000Z',
  account: { username: 'ana', name: 'Ana', memberSince: '2026-01-01T00:00:00.000Z' },
  profile: null,
  sharesWishList: false,
  goals: [],
  following: [],
  suggestions: [],
  invitedBy: null,
  invitations: [],
  owned: [
    {
      ...entry(DUNE, '9788497596671'),
      editionTitle: 'Dune, "la saga"',
      formats: ['paper', 'ebook'],
    },
    { ...entry(MESSIAH, '9788466356961'), formats: ['ebook'] },
    {
      ...entry({ bookId: '', title: 'Pending', authors: [] }, '9780000000002'),
      bookId: null,
      title: null,
    },
  ],
  wanted: [entry(HOBBIT, '9780261102217')],
  readings: [
    { ...DUNE, isFinished: true, startedOn: '2025-01-01', finishedOn: '2025-02-01' },
    { ...DUNE, isFinished: true, startedOn: '2026-01-01', finishedOn: '2026-02-01' },
    { ...MESSIAH, isFinished: false, startedOn: '2026-11-01', finishedOn: null },
    {
      bookId: 'gone',
      title: 'Given away',
      authors: ['Someone'],
      isFinished: true,
      startedOn: null,
      finishedOn: '2024-05-05',
    },
  ],
  ratings: [{ ...DUNE, stars: 5, ratedAt: '2026-02-02T00:00:00.000Z' }],
  reviews: [
    {
      ...DUNE,
      text: '=SUM(1)\nwonderful, truly',
      hasSpoilers: false,
      writtenAt: '2026-02-02T00:00:00.000Z',
      updatedAt: '2026-02-02T00:00:00.000Z',
    },
  ],
};

test('the CSV has a row for each book, with how it was read, rated and reviewed', () => {
  const lines = toCsv(DATA).split('\r\n');

  assert.deepEqual(lines, [
    'Title,Authors,ISBN,Shelf,Format,Date Added,Reading Status,Date Started,Date Finished,Read Count,Rating,Review',
    `"Dune, ""la saga""",Frank Herbert,9788497596671,owned,"paper, ebook",2026-03-04,read,2026-01-01,2026-02-01,2,5,"'=SUM(1)\nwonderful, truly"`,
    'Dune Messiah,Frank Herbert,9788466356961,owned,ebook,2026-03-04,reading,2026-11-01,,,,',
    ',,9780000000002,owned,,2026-03-04,,,,,,',
    'The Hobbit,J. R. R. Tolkien,9780261102217,wanted,,2026-03-04,,,,,,',
    'Given away,Someone,,,,,read,,2024-05-05,1,,',
  ]);
});
