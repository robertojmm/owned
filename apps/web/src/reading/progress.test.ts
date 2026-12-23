import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finishOn } from './days';
import { progressOf } from './progress';

const id = '3b81b6f4-941e-4af8-a860-f5214d76bd4a';

test('tells how much of the book is read', () => {
  assert.deepEqual(progressOf({ id, isFinished: false, page: 133, pages: 400 }), {
    page: 133,
    pages: 400,
    percent: 33,
    isAtTheEnd: false,
  });
  assert.equal(progressOf({ id, isFinished: false, page: 400, pages: 400 })?.isAtTheEnd, true);
  assert.equal(progressOf({ id, isFinished: false }), undefined);
});

test('forgets the page once the reading is finished', () => {
  assert.deepEqual(
    finishOn(
      { id, isFinished: false, startedOn: '2026-12-01', page: 400, pages: 400 },
      '2026-12-23',
    ),
    {
      id,
      isFinished: true,
      startedOn: '2026-12-01',
      finishedOn: '2026-12-23',
    },
  );
});
