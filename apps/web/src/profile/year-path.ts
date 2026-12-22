import { profilePath } from './profile-path';

const JANUARY = 0;

export function shownYear(today: Date): number {
  return today.getMonth() === JANUARY ? today.getFullYear() - 1 : today.getFullYear();
}

export function yearPath(username: string, year: number): string {
  return `${profilePath(username)}/year/${year}`;
}
