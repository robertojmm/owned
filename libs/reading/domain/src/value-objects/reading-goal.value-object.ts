import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidReadingGoalException } from '../exceptions/invalid-reading-goal.exception';

export const MIN_READING_GOAL = 1;
export const MAX_READING_GOAL = 365;

export class ReadingGoal extends ValueObject<{ target: number }> {
  static fromNumber(target: number): ReadingGoal {
    if (!Number.isInteger(target) || target < MIN_READING_GOAL || target > MAX_READING_GOAL) {
      throw new InvalidReadingGoalException(target);
    }

    return new ReadingGoal({ target });
  }

  toPrimitives(): number {
    return this.props.target;
  }
}
