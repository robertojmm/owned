import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Uuid } from '@owned/domain-driven-design-domain';

import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { InvalidReadingProgressException } from '../exceptions/invalid-reading-progress.exception';
import { Reading } from './reading.entity';

const id = Uuid.generate().toPrimitives();

describe('Reading', () => {
  test('may lack any of its dates', () => {
    for (const dates of [
      {},
      { startedOn: '2026-12-01' },
      { finishedOn: '2026-12-01' },
      { startedOn: '2026-12-01', finishedOn: '2026-12-01' },
    ]) {
      const { startedOn, finishedOn } = dates as { startedOn?: string; finishedOn?: string };

      assert.deepEqual(Reading.fromPrimitives({ id, isFinished: true, ...dates }).toPrimitives(), {
        id,
        isFinished: true,
        startedOn,
        finishedOn,
      });
    }
  });

  test('does not end before it starts, nor while in progress', () => {
    assert.throws(
      () =>
        Reading.fromPrimitives({
          id,
          isFinished: true,
          startedOn: '2026-12-02',
          finishedOn: '2026-12-01',
        }),
      InvalidReadingDatesException,
    );
    assert.throws(
      () => Reading.fromPrimitives({ id, isFinished: false, finishedOn: '2026-12-01' }),
      InvalidReadingDatesException,
    );
  });

  test('keeps the page it goes by and tells how much is read', () => {
    const reading = Reading.fromPrimitives({ id, isFinished: false, page: 133, pages: 400 });

    assert.equal(reading.progress?.percent, 33);
    assert.equal(reading.progress?.isAtTheEnd, false);
    assert.deepEqual(
      { ...reading.toPrimitives(), startedOn: undefined, finishedOn: undefined },
      { id, isFinished: false, startedOn: undefined, finishedOn: undefined, page: 133, pages: 400 },
    );
    assert.equal(
      Reading.fromPrimitives({ id, isFinished: false, page: 400, pages: 400 }).progress?.isAtTheEnd,
      true,
    );
  });

  test('has no progress once finished, nor a page beyond the book', () => {
    for (const reading of [
      { isFinished: true, page: 10, pages: 400 },
      { isFinished: false, page: 401, pages: 400 },
      { isFinished: false, page: -1, pages: 400 },
      { isFinished: false, page: 1.5, pages: 400 },
      { isFinished: false, page: 0, pages: 0 },
      { isFinished: false, page: 1, pages: 10_001 },
      { isFinished: false, pages: 400 },
      { isFinished: false, page: 10 },
    ]) {
      assert.throws(
        () => Reading.fromPrimitives({ id, ...reading }),
        InvalidReadingProgressException,
      );
    }
  });
});
