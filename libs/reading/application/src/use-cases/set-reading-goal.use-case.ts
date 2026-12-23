import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import { ReadingGoal } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { GoalYearClosedException } from '../exceptions/goal-year-closed.exception';
import type { ReadingGoals } from '../ports/reading-goals';
import type { ReadingGoalView } from '../views/reading-goal-view';

export interface SetReadingGoalInput {
  userId: string;
  year: number;
  target?: number;
}

export class SetReadingGoalUseCase extends UseCase<SetReadingGoalInput, ReadingGoalView> {
  constructor(
    private readonly goals: ReadingGoals,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ userId, year, target }: SetReadingGoalInput): Promise<ReadingGoalView> {
    const reader = UserId.fromString(userId);

    if (Math.abs(year - this.clock.now().getUTCFullYear()) > 1) {
      throw new GoalYearClosedException(year);
    }

    if (target === undefined) {
      await this.goals.remove(reader, year);
    } else {
      await this.goals.save(reader, year, ReadingGoal.fromNumber(target));
    }

    return {
      year,
      ...(target !== undefined && { target }),
      finishedCount: await this.goals.countFinished(reader, year),
    };
  }
}
