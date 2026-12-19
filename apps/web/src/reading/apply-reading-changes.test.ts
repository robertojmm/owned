import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { DomainException, Uuid } from '@owned/domain-driven-design-domain';
import { Hlc, type ReadingChange } from '@owned/sync-protocol';

import type { DeviceChange } from '../device/device-database';
import { applyReadingChanges } from './apply-reading-changes';
import { toNewReadingChange } from './to-new-reading-change';
import type { BookReadings } from './types';

const DUNE = '11111111-1111-4111-8111-111111111111';
const FIRST = '22222222-2222-4222-8222-222222222222';
const SECOND = '33333333-3333-4333-8333-333333333333';
const NOW = new Date('2026-12-19T09:00:00Z');
const hlc = new Hlc({ time: NOW.getTime(), counter: 0, deviceId: Uuid.generate() }).toPrimitives();

const queued = (change: ReadingChange, status: DeviceChange['status'] = 'pending') =>
  ({ ...change, id: SECOND, hlc, userId: 'reader', status }) as DeviceChange;
const save = (id: string, isFinished: boolean, startedOn?: string): ReadingChange => ({
  type: 'save-reading',
  bookId: DUNE,
  reading: { id, isFinished, startedOn },
});
const rate = (rating: number): ReadingChange => ({ type: 'rate', bookId: DUNE, rating });
const forget: ReadingChange = { type: 'remove-reading', bookId: DUNE, readingId: FIRST };
const read: BookReadings = {
  bookId: DUNE,
  status: 'read',
  rating: 3,
  readings: [{ id: FIRST, isFinished: true }],
};

describe('Readings changed on the device', () => {
  test('show at once, before being sent', () => {
    const [book] = applyReadingChanges(
      [],
      [save(FIRST, true), rate(4)].map(one => queued(one)),
    );

    assert.equal(book.status, 'read');
    assert.equal(book.rating, 4);
    assert.equal(applyReadingChanges([read], [queued(save(SECOND, false))])[0].status, 'reading');
  });

  test('leave the other books, and those without readings, as the server tells them', () => {
    const other = { ...read, bookId: SECOND };

    assert.deepEqual(applyReadingChanges([read, other], [queued(forget)]), [other]);
  });

  test('do not count once rejected, nor when the rules forbid them', () => {
    const collection = { type: 'add', list: 'owned', id: FIRST, hlc, bookId: DUNE } as DeviceChange;

    assert.deepEqual(applyReadingChanges([read], [queued(rate(5), 'rejected'), collection]), [
      read,
    ]);
    assert.deepEqual(applyReadingChanges([], [queued(rate(5))]), []);
  });

  test('are checked before being kept, and tell their book', () => {
    const shelves = {
      owned: [
        { bookId: DUNE, title: 'Dune', authors: [], isManual: false, addedAt: '', entries: [] },
      ],
      wanted: [],
    };
    const check = (change: ReadingChange, books: BookReadings[] = []) =>
      toNewReadingChange(change, books, shelves, NOW);

    assert.throws(() => check(rate(4)), DomainException);
    assert.throws(() => check(save(FIRST, false, '2027-01-01')), DomainException);
    assert.equal(check(rate(4), [read]).book?.title, 'Dune');

    const { reading } = check(save(FIRST, false, '')) as { reading?: object };
    assert.deepEqual(JSON.parse(JSON.stringify(reading)), { id: FIRST, isFinished: false });
  });
});
