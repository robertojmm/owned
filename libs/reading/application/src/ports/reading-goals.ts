import type { ReadingGoal } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

export abstract class ReadingGoals {
  abstract find(userId: UserId, year: number): Promise<ReadingGoal | undefined>;
  abstract save(userId: UserId, year: number, goal: ReadingGoal): Promise<void>;
  abstract remove(userId: UserId, year: number): Promise<void>;
  abstract countFinished(userId: UserId, year: number): Promise<number>;
}
