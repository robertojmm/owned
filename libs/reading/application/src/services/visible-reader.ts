import { ReaderProfile } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import type { PublicProfileReader, PublicReader } from '../ports/public-profile-reader';
import type { ReaderProfileRepository } from '../ports/reader-profile.repository';

export interface VisibleReader {
  reader: PublicReader;
  profile: ReaderProfile;
  viewer: UserId;
  isOwn: boolean;
}

export async function findVisibleReader(
  readers: PublicProfileReader,
  profiles: ReaderProfileRepository,
  username: string,
  viewerId: string,
): Promise<VisibleReader> {
  const reader = await readers.findReader(username.toLowerCase());

  if (!reader) {
    throw new ReaderNotFoundException(username);
  }

  const profile = (await profiles.find(reader.userId)) ?? ReaderProfile.byDefault(reader.userId);
  const viewer = UserId.fromString(viewerId);
  const isOwn = reader.userId.isEqualTo(viewer);

  if (!profile.isPublic && !isOwn) {
    throw new ReaderNotFoundException(username);
  }

  return { reader, profile, viewer, isOwn };
}
