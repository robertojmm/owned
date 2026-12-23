import { Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { ReadingGoals } from '../ports/reading-goals';
import type { ReadingGoalView } from '../views/reading-goal-view';

export interface GetReadingGoalInput {
  userId: string;
  year: number;
}

export class GetReadingGoalQuery extends Query<GetReadingGoalInput, ReadingGoalView> {
  constructor(private readonly goals: ReadingGoals) {
    super();
  }

  async execute({ userId, year }: GetReadingGoalInput): Promise<ReadingGoalView> {
    const reader = UserId.fromString(userId);
    const [goal, finishedCount] = await Promise.all([
      this.goals.find(reader, year),
      this.goals.countFinished(reader, year),
    ]);

    return { year, ...(goal && { target: goal.toPrimitives() }), finishedCount };
  }
}
