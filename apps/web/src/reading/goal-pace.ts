export type GoalPace =
  | { kind: 'met' }
  | { kind: 'missed'; left: number }
  | { kind: 'ahead' | 'behind'; count: number }
  | { kind: 'onPace' }
  | { kind: 'notStarted' };

const DAY = 24 * 60 * 60 * 1000;

export function goalPace(
  target: number,
  finishedCount: number,
  year: number,
  today: Date,
): GoalPace {
  if (finishedCount >= target) {
    return { kind: 'met' };
  }

  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);

  if (today >= end) {
    return { kind: 'missed', left: target - finishedCount };
  }
  if (today < start) {
    return { kind: 'notStarted' };
  }

  const elapsed = Math.floor((today.getTime() - start.getTime()) / DAY) + 1;
  const days = Math.round((end.getTime() - start.getTime()) / DAY);
  const difference = finishedCount - Math.round((target * elapsed) / days);

  if (difference === 0) {
    return { kind: 'onPace' };
  }

  return difference > 0
    ? { kind: 'ahead', count: difference }
    : { kind: 'behind', count: -difference };
}
