import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { createClient } from 'redis';

import type { Nullish } from '@owned/custom-types';

import { TemporaryStore } from './temporary-store';

export class RedisTemporaryStore extends TemporaryStore implements OnModuleDestroy {
  private readonly logger = new Logger(RedisTemporaryStore.name);
  private readonly client;

  constructor(url: string) {
    super();
    // Instead of retrying forever, which leaves requests hanging, each command connects if needed.
    this.client = createClient({ url, socket: { reconnectStrategy: false } });
    this.client.on('error', error => this.logger.error(error));
  }

  async get<Value>(key: string): Promise<Nullish<Value>> {
    await this.connect();
    const value = await this.client.get(key);

    return value === null ? undefined : JSON.parse(value);
  }

  async set(key: string, value: unknown, ttlInSeconds: number): Promise<void> {
    await this.connect();
    await this.client.set(key, JSON.stringify(value), {
      expiration: { type: 'EX', value: ttlInSeconds },
    });
  }

  async delete(key: string): Promise<void> {
    await this.connect();
    await this.client.del(key);
  }

  async increment(key: string, ttlInSeconds: number): Promise<number> {
    await this.connect();
    const [count] = await this.client
      .multi()
      .incr(key)
      // NX: only when the counter has no expiration yet, that is, when it has just been created.
      .expire(key, ttlInSeconds, 'NX')
      .exec();

    return Number(count);
  }

  async pushToList(key: string, value: unknown, ttlInSeconds: number): Promise<void> {
    await this.connect();
    await this.client.multi().rPush(key, JSON.stringify(value)).expire(key, ttlInSeconds).exec();
  }

  async lastOfList<Value>(key: string, count: number): Promise<Value[]> {
    if (count <= 0) {
      return [];
    }

    await this.connect();
    const values = await this.client.lRange(key, -count, -1);

    return values.map(value => JSON.parse(value));
  }

  async popFromList(key: string): Promise<void> {
    await this.connect();
    await this.client.rPop(key);
  }

  onModuleDestroy(): void {
    if (this.client.isOpen) {
      this.client.destroy();
    }
  }

  private async connect(): Promise<void> {
    if (!this.client.isOpen) {
      await this.client.connect();
    }
  }
}
