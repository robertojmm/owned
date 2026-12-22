export const DEMO_LIFETIME_IN_HOURS = 24;
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

export function hoursLeft(createdAt: string | Date | undefined, now: Date): number {
  if (!createdAt) {
    return DEMO_LIFETIME_IN_HOURS;
  }

  const endsAt = new Date(createdAt).getTime() + DEMO_LIFETIME_IN_HOURS * ONE_HOUR_IN_MS;

  return Math.min(
    DEMO_LIFETIME_IN_HOURS,
    Math.max(1, Math.ceil((endsAt - now.getTime()) / ONE_HOUR_IN_MS)),
  );
}
