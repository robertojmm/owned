import { LRUCache } from 'lru-cache';

import type { Nullish } from '@owned/custom-types';

import { TemporaryStore } from './temporary-store';

const MAX_VALUES = 100;

export class InMemoryTemporaryStore extends TemporaryStore {
  private readonly values: LRUCache<string, string>;

  constructor(maxValues = MAX_VALUES) {
    super();
    this.values = new LRUCache({ max: maxValues });
  }

  async get<Value>(key: string): Promise<Nullish<Value>> {
    const value = this.values.get(key);

    return value === undefined ? undefined : JSON.parse(value);
  }

  async set(key: string, value: unknown, ttlInSeconds: number): Promise<void> {
    this.values.set(key, JSON.stringify(value), { ttl: ttlInSeconds * 1000 });
  }

  async increment(key: string, ttlInSeconds: number): Promise<number> {
    const count = Number(this.values.get(key) ?? 0) + 1;

    this.values.set(key, JSON.stringify(count), { ttl: ttlInSeconds * 1000, noUpdateTTL: true });

    return count;
  }

  async pushToList(key: string, value: unknown, ttlInSeconds: number): Promise<void> {
    const list = (await this.get<unknown[]>(key)) ?? [];

    await this.set(key, [...list, value], ttlInSeconds);
  }

  async lastOfList<Value>(key: string, count: number): Promise<Value[]> {
    const list = (await this.get<Value[]>(key)) ?? [];

    return count > 0 ? list.slice(-count) : [];
  }

  async popFromList(key: string): Promise<void> {
    const list = await this.get<unknown[]>(key);

    if (list?.length) {
      // Keeping what is left of its time.
      this.values.set(key, JSON.stringify(list.slice(0, -1)), { noUpdateTTL: true });
    }
  }

  async delete(key: string): Promise<void> {
    this.values.delete(key);
  }
}
