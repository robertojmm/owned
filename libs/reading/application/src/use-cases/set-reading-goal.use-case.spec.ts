import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { InvalidReadingGoalException } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { GoalYearClosedException } from '../exceptions/goal-year-closed.exception';
import { GetReadingGoalQuery } from '../queries/get-reading-goal.query';
import { FixedClock, InMemoryReadingGoals } from '../test-support/fakes';
import { SetReadingGoalUseCase } from './set-reading-goal.use-case';

const reader = UserId.generate().toPrimitives();

let goals: InMemoryReadingGoals;
let setGoal: SetReadingGoalUseCase;
let getGoal: GetReadingGoalQuery;

beforeEach(() => {
  goals = new InMemoryReadingGoals();
  goals.finished.set(`${reader}:2026`, 5);
  setGoal = new SetReadingGoalUseCase(goals, new FixedClock());
  getGoal = new GetReadingGoalQuery(goals);
});

test('sets, changes and removes the goal of a year, telling the books finished', async () => {
  assert.deepEqual(await getGoal.execute({ userId: reader, year: 2026 }), {
    year: 2026,
    finishedCount: 5,
  });
  assert.deepEqual(await setGoal.execute({ userId: reader, year: 2026, target: 24 }), {
    year: 2026,
    target: 24,
    finishedCount: 5,
  });
  await setGoal.execute({ userId: reader, year: 2026, target: 30 });
  assert.equal((await getGoal.execute({ userId: reader, year: 2026 })).target, 30);

  await setGoal.execute({ userId: reader, year: 2026 });
  assert.equal((await getGoal.execute({ userId: reader, year: 2026 })).target, undefined);
});

test('a goal goes from one to 365 books, for this year or the next', async () => {
  await setGoal.execute({ userId: reader, year: 2027, target: 12 });

  await assert.rejects(
    setGoal.execute({ userId: reader, year: 2026, target: 0 }),
    InvalidReadingGoalException,
  );
  await assert.rejects(
    setGoal.execute({ userId: reader, year: 2028, target: 12 }),
    GoalYearClosedException,
  );
  await assert.rejects(
    setGoal.execute({ userId: reader, year: 2020, target: 12 }),
    GoalYearClosedException,
  );
});
