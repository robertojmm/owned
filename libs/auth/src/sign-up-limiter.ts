import type { Nullish } from '@owned/custom-types';
import type { TemporaryStore } from '@owned/temporary-store';

import { hashKey } from './hash-key';

const ONE_DAY_IN_SECONDS = 60 * 60 * 24;
const MAX_SIGN_UPS_A_DAY = 5;

/**
 * Accounts are not confirmed by email, so each IP can only create a few of them a day.
 *
 * Only accounts actually created count: a mistake in the form does not. IPs are stored hashed.
 */
export class SignUpLimiter {
  constructor(
    private readonly store: TemporaryStore,
    private readonly secret: string,
    private readonly now: () => number = Date.now,
  ) {}

  async canSignUp(ip: Nullish<string>): Promise<boolean> {
    if (!ip) {
      return true;
    }

    return (await this.recentSignUps(ip)).length < MAX_SIGN_UPS_A_DAY;
  }

  async recordSignUp(ip: Nullish<string>): Promise<void> {
    if (!ip) {
      return;
    }

    const signUps = [...(await this.recentSignUps(ip)), this.now()];

    await this.store.set(this.keyOf(ip), signUps, ONE_DAY_IN_SECONDS);
  }

  /** When each sign up happened, in milliseconds. */
  private async recentSignUps(ip: string): Promise<number[]> {
    const since = this.now() - ONE_DAY_IN_SECONDS * 1000;
    const signUps = (await this.store.get<number[]>(this.keyOf(ip))) ?? [];

    return signUps.filter(time => time > since);
  }

  private keyOf(ip: string): string {
    return `sign-ups:${hashKey(this.secret, ip)}`;
  }
}
