const MINUTE_IN_MS = 60 * 1000;
const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60],
  ['month', 30 * 24 * 60],
  ['week', 7 * 24 * 60],
  ['day', 24 * 60],
  ['hour', 60],
  ['minute', 1],
];

export function timeAgo(date: string, now: Date, language: string | undefined): string {
  const minutes = Math.max(0, Math.round((now.getTime() - Date.parse(date)) / MINUTE_IN_MS));
  const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  const [unit, size] = UNITS.find(([, size]) => minutes >= size) ?? ['minute', 1];

  return format.format(-Math.floor(minutes / size), unit);
}
