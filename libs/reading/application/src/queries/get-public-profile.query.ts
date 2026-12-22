import { Query } from '@owned/domain-driven-design-application';
import { ReaderProfile } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import type { PublicProfileReader } from '../ports/public-profile-reader';
import type { ReaderProfileRepository } from '../ports/reader-profile.repository';
import type { PublicProfileView } from '../views/public-profile-view';

export interface GetPublicProfileInput {
  viewerId: string;
  username: string;
}

export class GetPublicProfileQuery extends Query<GetPublicProfileInput, PublicProfileView> {
  constructor(
    private readonly readers: PublicProfileReader,
    private readonly profiles: ReaderProfileRepository,
  ) {
    super();
  }

  async execute({ viewerId, username }: GetPublicProfileInput): Promise<PublicProfileView> {
    const reader = await this.readers.findReader(username.toLowerCase());

    if (!reader) {
      throw new ReaderNotFoundException(username);
    }

    const profile =
      (await this.profiles.find(reader.userId)) ?? ReaderProfile.byDefault(reader.userId);
    const isOwn = reader.userId.isEqualTo(UserId.fromString(viewerId));

    if (!profile.isPublic && !isOwn) {
      throw new ReaderNotFoundException(username);
    }

    return {
      username: reader.username,
      name: reader.name,
      avatar: profile.avatar.toPrimitives(),
      memberSince: reader.memberSince,
      isPublic: profile.isPublic,
      isOwn,
      ...(await this.readers.findBooks(reader.userId)),
    };
  }
}
