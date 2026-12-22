import { ValueObject } from '@owned/domain-driven-design-domain';
import type { UserId } from '@owned/shared-kernel';

import { InvalidAvatarException } from '../exceptions/invalid-avatar.exception';

export const AVATAR_STYLES = ['notionists', 'lorelei'] as const;
export const AVATAR_SEED_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export type AvatarStyle = (typeof AVATAR_STYLES)[number];

export interface AvatarPrimitives {
  style: AvatarStyle;
  seed: string;
}

export function isAvatarStyle(value: unknown): value is AvatarStyle {
  return AVATAR_STYLES.includes(value as AvatarStyle);
}

export class Avatar extends ValueObject<AvatarPrimitives> {
  static create(style: string, seed: string): Avatar {
    if (!isAvatarStyle(style)) {
      throw new InvalidAvatarException(`unknown style '${style}'`);
    }
    if (!AVATAR_SEED_PATTERN.test(seed)) {
      throw new InvalidAvatarException(`unusable seed '${seed}'`);
    }

    return new Avatar({ style, seed });
  }

  static byDefault(userId: UserId): Avatar {
    const hash = fnv1a(userId.toPrimitives());

    return new Avatar({
      style: AVATAR_STYLES[hash % AVATAR_STYLES.length] as AvatarStyle,
      seed: hash.toString(36),
    });
  }

  get style(): AvatarStyle {
    return this.props.style;
  }

  get seed(): string {
    return this.props.seed;
  }

  toPrimitives(): AvatarPrimitives {
    return { style: this.props.style, seed: this.props.seed };
  }
}

function fnv1a(text: string): number {
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
}
