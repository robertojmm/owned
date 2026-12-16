import type { Nullish } from '@owned/custom-types';

/** Keeps JSON values until they expire. */
export abstract class TemporaryStore {
  abstract get<Value>(key: string): Promise<Nullish<Value>>;
  abstract set(key: string, value: unknown, ttlInSeconds: number): Promise<void>;
  abstract delete(key: string): Promise<void>;

  /**
   * Adds one to a counter at once, even among simultaneous requests, and returns the new count.
   *
   * The counter expires once its time is up, counted from when it was created: adding does not extend it.
   */
  abstract increment(key: string, ttlInSeconds: number): Promise<number>;

  /** Adds a value at the end of a list, created if missing, which then expires in full afresh. */
  abstract pushToList(key: string, value: unknown, ttlInSeconds: number): Promise<void>;

  /** The last values of a list, as many as there are up to `count`, in the order they were added. */
  abstract lastOfList<Value>(key: string, count: number): Promise<Value[]>;

  /** Takes away the last value of a list, if any. */
  abstract popFromList(key: string): Promise<void>;
}
