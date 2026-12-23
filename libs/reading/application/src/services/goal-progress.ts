import type { UserId } from '@owned/shared-kernel';

import type { ReadingGoals } from '../ports/reading-goals';
import type { GoalProgressView } from '../views/reading-goal-view';

export async function findGoalProgress(
  goals: ReadingGoals,
  userId: UserId,
  year: number,
): Promise<GoalProgressView | undefined> {
  const goal = await goals.find(userId, year);

  if (!goal) {
    return undefined;
  }

  return { target: goal.toPrimitives(), finishedCount: await goals.countFinished(userId, year) };
}
