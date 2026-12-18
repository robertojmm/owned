import type { Nullish } from '@owned/custom-types';
import type { Uuid } from '@owned/domain-driven-design-domain';

import { Hlc, MAX_COUNTER } from '../value-objects/hlc.value-object';

export class HybridClock {
  constructor(
    private readonly deviceId: Uuid,
    private readonly now: () => number,
    private latest?: Nullish<Hlc>,
  ) {}

  get latestSeen(): Hlc | undefined {
    return this.latest ?? undefined;
  }

  tick(): Hlc {
    const now = this.now();
    const { latest, deviceId } = this;

    if (!latest || now > latest.time) {
      this.latest = new Hlc({ time: now, counter: 0, deviceId });
    } else if (latest.counter < MAX_COUNTER) {
      this.latest = new Hlc({ time: latest.time, counter: latest.counter + 1, deviceId });
    } else {
      this.latest = new Hlc({ time: latest.time + 1, counter: 0, deviceId });
    }

    return this.latest;
  }

  observe(seen: Hlc): void {
    if (!this.latest || seen.isAfter(this.latest)) {
      this.latest = seen;
    }
  }
}
