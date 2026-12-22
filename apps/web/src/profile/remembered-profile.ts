import { AVATAR_SEED_PATTERN, isAvatarStyle } from '@owned/reading-domain';

import type { ReaderProfile } from './types';

const keyOf = (userId: string) => `owned:profile:${userId}`;

export function rememberProfile(
  storage: Pick<Storage, 'setItem'>,
  userId: string,
  { avatar, isPublic }: ReaderProfile,
): void {
  storage.setItem(keyOf(userId), JSON.stringify({ avatar, isPublic }));
}

export function readRememberedProfile(
  storage: Pick<Storage, 'getItem'>,
  userId: string,
): ReaderProfile | undefined {
  try {
    const profile = JSON.parse(storage.getItem(keyOf(userId)) ?? 'null');
    const { style, seed } = profile?.avatar ?? {};

    return isAvatarStyle(style) &&
      typeof seed === 'string' &&
      AVATAR_SEED_PATTERN.test(seed) &&
      typeof profile.isPublic === 'boolean'
      ? { avatar: { style, seed }, isPublic: profile.isPublic }
      : undefined;
  } catch {
    return undefined;
  }
}

export function forgetProfile(storage: Pick<Storage, 'removeItem'>, userId: string): void {
  storage.removeItem(keyOf(userId));
}
