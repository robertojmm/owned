import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Uuid } from '@owned/domain-driven-design-domain';

import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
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
});
