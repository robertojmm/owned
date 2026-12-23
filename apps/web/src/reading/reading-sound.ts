import type { ReadingChange } from '@owned/sync-protocol';

import type { SoundName } from '../sounds/sounds';
import type { BookReadings, ReadingGoal } from './types';

export interface ReadingSound {
  name: SoundName;
  count?: number;
}

export function readingSoundOf(
  change: ReadingChange,
  books: readonly BookReadings[],
  goal: ReadingGoal | undefined,
  year: number,
): ReadingSound | undefined {
  if (change.type === 'rate') {
    return { name: 'stars', count: change.rating };
  }
  if (change.type !== 'save-reading' || !change.reading.isFinished) {
    return undefined;
  }

  const before = books
    .find(({ bookId }) => bookId === change.bookId)
    ?.readings.find(({ id }) => id === change.reading.id);

  if (before?.isFinished) {
    return undefined;
  }

  const { finishedOn } = change.reading;
  const isThisYear = !finishedOn || finishedOn.startsWith(`${year}-`);
  const reachesGoal =
    isThisYear &&
    goal?.year === year &&
    goal.target !== undefined &&
    goal.finishedCount + 1 === goal.target;

  return { name: reachesGoal ? 'goal' : 'finished' };
}
