import type { ReadingPrimitives } from '@owned/reading-domain';

export function toDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

export function finishOn(
  { page: _page, pages: _pages, ...reading }: ReadingPrimitives,
  today: string,
): ReadingPrimitives {
  const { startedOn } = reading;

  return {
    ...reading,
    isFinished: true,
    finishedOn: startedOn && startedOn > today ? startedOn : today,
  };
}

export function formatDay(day: string, language: string): string {
  return createFormat(language).format(new Date(day));
}

export function formatDays(from: string, to: string, language: string): string {
  return createFormat(language).formatRange(new Date(from), new Date(to));
}

function createFormat(language: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' });
}
