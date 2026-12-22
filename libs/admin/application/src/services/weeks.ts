import type { WeekCount } from '../ports/admin-reports';

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;
const DAYS_IN_A_WEEK = 7;

export function weekStartOf(day: Date): Date {
  const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  const daysSinceMonday = (start.getUTCDay() + DAYS_IN_A_WEEK - 1) % DAYS_IN_A_WEEK;

  return new Date(start.getTime() - daysSinceMonday * ONE_DAY_IN_MS);
}

export function firstWeekStart(now: Date, weeks: number): Date {
  return new Date(weekStartOf(now).getTime() - (weeks - 1) * DAYS_IN_A_WEEK * ONE_DAY_IN_MS);
}

export function fillWeeks(counts: readonly WeekCount[], now: Date, weeks: number): WeekCount[] {
  const first = firstWeekStart(now, weeks).getTime();
  const byWeek = new Map(counts.map(({ weekStart, count }) => [weekStart, count]));

  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = new Date(first + index * DAYS_IN_A_WEEK * ONE_DAY_IN_MS)
      .toISOString()
      .slice(0, 10);

    return { weekStart, count: byWeek.get(weekStart) ?? 0 };
  });
}
