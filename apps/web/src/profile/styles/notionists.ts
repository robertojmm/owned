import { createAvatar } from '@dicebear/core';
import * as notionists from '@dicebear/notionists';

import { AVATAR_BACKGROUNDS } from '../draw-avatar';

export function draw(seed: string): string {
  return createAvatar(notionists, {
    seed,
    backgroundColor: AVATAR_BACKGROUNDS,
    backgroundType: ['solid'],
  }).toDataUri();
}
