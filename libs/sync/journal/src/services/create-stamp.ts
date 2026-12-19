import type { Nullish } from '@owned/custom-types';
import type { HybridClock } from '@owned/sync-protocol';

export type Stamp = (previous: Nullish<string>) => string;

export function createStamp(clock: HybridClock, preferred: Nullish<string>): Stamp {
  let now: string | undefined;

  return previous => {
    if (preferred && (!previous || preferred > previous)) {
      return preferred;
    }
    now ??= clock.tick().toPrimitives();

    return now;
  };
}
