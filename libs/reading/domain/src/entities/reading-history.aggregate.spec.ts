import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Uuid } from '@owned/domain-driven-design-domain';
import { BookId } from '@owned/shared-kernel';

import { AlreadyReadingException } from '../exceptions/already-reading.exception';
import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { NotReadException } from '../exceptions/not-read.exception';
import { Rating } from '../value-objects/rating.value-object';
import { Reading, type ReadingPrimitives } from './reading.entity';
import { ReadingHistory } from './reading-history.aggregate';

const NOW = new Date('2026-12-19T09:00:00Z');

const reading = (props: Partial<ReadingPrimitives> = {}) =>
  Reading.fromPrimitives({ id: Uuid.generate().toPrimitives(), isFinished: true, ...props });
const inProgress = (startedOn?: string) => reading({ isFinished: false, startedOn });
const history = (...readings: Reading[]) =>
  readings.reduce((all, one) => all.withReading(one, NOW), new ReadingHistory(BookId.generate()));

describe('ReadingHistory', () => {
  test('tells the status from the readings', () => {
    assert.equal(history().status, 'to-read');
    assert.equal(history(inProgress()).status, 'reading');
    assert.equal(history(reading()).status, 'read');
    assert.equal(history(reading(), inProgress()).status, 'reading');
  });

  test('keeps each time the book was read', () => {
    const undated = reading();
    const old = reading({ finishedOn: '2019-08-01' });
    const recent = reading({ startedOn: '2025-03-04' });
    const current = inProgress('2018-01-01');

    assert.deepEqual(history(undated, old, current, recent).newestFirst, [
      current,
      recent,
      old,
      undated,
    ]);
  });

  test('finishes the reading in progress instead of adding another', () => {
    const started = inProgress('2026-12-01');
    const finished = Reading.fromPrimitives({
      ...started.toPrimitives(),
      isFinished: true,
      finishedOn: '2026-12-19',
    });

    assert.deepEqual(history(started, finished).readings, [finished]);
  });

  test('has a single reading in progress', () => {
    assert.throws(() => history(inProgress(), inProgress()), AlreadyReadingException);
  });

  test('has no readings in the future, wherever the reader is', () => {
    assert.doesNotThrow(() => history(inProgress('2026-12-19')));
    assert.throws(() => history(inProgress('2026-12-20')), InvalidReadingDatesException);
    assert.doesNotThrow(() =>
      history().withReading(inProgress('2026-12-20'), new Date('2026-12-19T10:00:00Z')),
    );
  });

  test('is rated only once read', () => {
    const rating = Rating.fromNumber(4);

    assert.throws(() => history().ratedWith(rating), NotReadException);
    assert.throws(() => history(inProgress()).ratedWith(rating), NotReadException);
    assert.equal(history(reading()).ratedWith(rating).rating, rating);
    assert.equal(history(reading(), inProgress()).ratedWith(rating).rating, rating);
  });

  test('keeps its rating while any finished reading is left', () => {
    const first = reading();
    const second = reading();
    const rated = history(first, second).ratedWith(Rating.fromNumber(5));

    assert.equal(rated.withoutReading(first.id).rating, rated.rating);
    assert.equal(rated.withoutReading(first.id).withoutReading(second.id).rating, undefined);
    assert.equal(rated.withoutRating().rating, undefined);
  });
});
