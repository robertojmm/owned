const SEED_LENGTH = 10;

export function newSeed(random: () => number = Math.random): string {
  return Array.from({ length: SEED_LENGTH }, () => Math.floor(random() * 36).toString(36)).join('');
}
