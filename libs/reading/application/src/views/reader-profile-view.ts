import type { AvatarPrimitives, ReaderProfile } from '@owned/reading-domain';

export interface ReaderProfileView {
  avatar: AvatarPrimitives;
  isPublic: boolean;
}

export function toReaderProfileView({ avatar, isPublic }: ReaderProfile): ReaderProfileView {
  return { avatar: avatar.toPrimitives(), isPublic };
}
