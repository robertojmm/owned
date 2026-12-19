import assert from 'node:assert/strict';
import { test } from 'node:test';

import { InvalidRatingException } from '../exceptions/invalid-rating.exception';
import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { Rating } from './rating.value-object';
import { ReadingDate } from './reading-date.value-object';

test('a rating goes from one to five whole stars', () => {
  for (const value of [1, 2, 3, 4, 5]) {
    assert.equal(Rating.fromNumber(value).toPrimitives(), value);
  }
  for (const value of [0, 6, -1, 3.5, Number.NaN]) {
    assert.throws(() => Rating.fromNumber(value), InvalidRatingException);
  }
});

test('a reading date is a day of the calendar', () => {
  assert.equal(ReadingDate.fromString('2024-02-29').toPrimitives(), '2024-02-29');

  for (const value of ['2025-02-29', '2026-13-01', '2026-1-1', '2026-12-19T00:00:00Z', '']) {
    assert.throws(() => ReadingDate.fromString(value), InvalidReadingDatesException);
  }
});
