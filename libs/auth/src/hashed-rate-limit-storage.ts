import type { BetterAuthOptions } from 'better-auth';

import type { TemporaryStore } from '@owned/temporary-store';

import { hashKey } from './hash-key';

type RateLimitStorage = NonNullable<NonNullable<BetterAuthOptions['rateLimit']>['customStorage']>;
type RateLimitRule = Parameters<RateLimitStorage['consume']>[1];

/**
 * Where Better Auth counts the requests of each IP, without keeping the IPs: its keys hold them.
 *
 * Counts by fixed windows, as Better Auth does with Redis, which may allow up to twice the limit
 * across the boundary of two windows.
 */
export class HashedRateLimitStorage implements RateLimitStorage {
  constructor(
    private readonly store: TemporaryStore,
    private readonly secret: string,
  ) {}

  async consume(key: string, rule: RateLimitRule) {
    const count = await this.store.increment(
      `rate-limit:${hashKey(this.secret, key)}`,
      rule.window,
    );

    return count <= rule.max
      ? { allowed: true, retryAfter: null }
      : { allowed: false, retryAfter: rule.window };
  }
}
