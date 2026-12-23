export abstract class ReachedGoals {
  abstract findUnnoticed(year: number, userId?: string): Promise<string[]>;
}
