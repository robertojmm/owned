import { createAvatar } from '@dicebear/core';
import * as lorelei from '@dicebear/lorelei';

import { AVATAR_BACKGROUNDS } from '../draw-avatar';

export function draw(seed: string): string {
  return createAvatar(lorelei, {
    seed,
    backgroundColor: AVATAR_BACKGROUNDS,
    backgroundType: ['solid'],
  }).toDataUri();
}
