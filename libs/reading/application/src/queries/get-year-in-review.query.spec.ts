import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { ReaderProfile, ReadingGoal } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import type { YearReadingRecord } from '../ports/year-in-review-reader';
import {
  InMemoryPublicProfileReader,
  InMemoryReaderProfiles,
  InMemoryReadingGoals,
  InMemoryYearInReviewReader,
  RecordedEditionDetailsRequests,
} from '../test-support/fakes';
import { GetYearInReviewQuery } from './get-year-in-review.query';

const owner = UserId.generate();
const other = UserId.generate().toPrimitives();

const record = (bookId: string, details: Partial<YearReadingRecord> = {}): YearReadingRecord => ({
  bookId,
  title: bookId.toUpperCase(),
  authors: [],
  coverUrl: null,
  isPrivate: false,
  startedOn: null,
  finishedOn: '2026-05-01',
  rating: null,
  pageCount: null,
  isbnToLookUp: null,
  isReread: false,
  ...details,
});

let readers: InMemoryPublicProfileReader;
let profiles: InMemoryReaderProfiles;
let years: InMemoryYearInReviewReader;
let editionDetails: RecordedEditionDetailsRequests;
let goals: InMemoryReadingGoals;
let query: GetYearInReviewQuery;

beforeEach(() => {
  readers = new InMemoryPublicProfileReader();
  profiles = new InMemoryReaderProfiles();
  years = new InMemoryYearInReviewReader();
  editionDetails = new RecordedEditionDetailsRequests();
  goals = new InMemoryReadingGoals();
  query = new GetYearInReviewQuery(readers, profiles, years, editionDetails, goals);
  readers.readers.push({
    userId: owner,
    username: 'anareads',
    name: 'AnaReads',
    memberSince: new Date('2025-01-01'),
  });
  years.counts.push({ year: 2025, count: 4 }, { year: 2026, count: 3 });
  years.added = 7;
  years.undated = 2;
  years.readings.push(
    record('dune', { pageCount: 600, rating: 5, coverUrl: '/covers/dune' }),
    record('notes', { isPrivate: true, isbnToLookUp: '9780000000001' }),
    record('ubik', { isbnToLookUp: '9780000000002', finishedOn: '2026-07-02' }),
    record('old', { finishedOn: '2025-03-03' }),
  );
});

test('reviews the own year, private books included, and asks for the missing pages', async () => {
  const review = await query.execute({
    viewerId: owner.toPrimitives(),
    username: 'AnaReads',
    year: 2026,
  });

  assert.equal(review.isOwn, true);
  assert.equal(review.readCount, 3);
  assert.deepEqual(review.years, [2026, 2025]);
  assert.equal(review.previousYearCount, 4);
  assert.equal(review.addedCount, 7);
  assert.equal(review.undatedCount, 2);
  assert.deepEqual(review.pages, { total: 600, bookCount: 1 });
  assert.equal(review.pendingPageCount, 2);
  assert.deepEqual(
    review.books.map(({ bookId }) => bookId),
    ['dune', 'notes', 'ubik'],
  );
  assert.deepEqual(review.favorites, [
    { bookId: 'dune', title: 'DUNE', authors: [], coverUrl: '/covers/dune' },
  ]);
  assert.deepEqual(editionDetails.requested, [['9780000000001', '9780000000002']]);
});

test('shows a public year to others without naming the private books', async () => {
  await profiles.save(ReaderProfile.byDefault(owner).shown());

  const review = await query.execute({ viewerId: other, username: 'anareads', year: 2026 });

  assert.equal(review.isOwn, false);
  assert.equal(review.readCount, 3);
  assert.equal(review.undatedCount, undefined);
  assert.deepEqual(
    review.books.map(({ bookId, finishedOn }) => ({ bookId, finishedOn })),
    [
      { bookId: 'dune', finishedOn: undefined },
      { bookId: 'ubik', finishedOn: undefined },
    ],
  );
});

test('hides the year of a private profile from others', async () => {
  await assert.rejects(
    query.execute({ viewerId: other, username: 'anareads', year: 2026 }),
    ReaderNotFoundException,
  );
});

test('asks for nothing when every page count is known', async () => {
  await query.execute({ viewerId: owner.toPrimitives(), username: 'anareads', year: 2025 });

  assert.deepEqual(editionDetails.requested, []);
});

test('tells how the goal of the year went, rereads and undated readings included', async () => {
  await profiles.save(ReaderProfile.byDefault(owner).shown());
  goals.goals.set(`${owner.toPrimitives()}:2026`, ReadingGoal.fromNumber(12));
  goals.finished.set(`${owner.toPrimitives()}:2026`, 14);

  const review = await query.execute({
    viewerId: owner.toPrimitives(),
    username: 'anareads',
    year: 2026,
  });
  const before = await query.execute({
    viewerId: owner.toPrimitives(),
    username: 'anareads',
    year: 2025,
  });

  assert.deepEqual(review.goal, { target: 12, finishedCount: 14 });
  assert.equal(before.goal, undefined);
});
