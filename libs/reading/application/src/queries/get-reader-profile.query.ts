import { Query } from '@owned/domain-driven-design-application';
import { ReaderProfile } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import type { ReaderProfileRepository } from '../ports/reader-profile.repository';
import { type ReaderProfileView, toReaderProfileView } from '../views/reader-profile-view';

export interface GetReaderProfileInput {
  userId: string;
}

export class GetReaderProfileQuery extends Query<GetReaderProfileInput, ReaderProfileView> {
  constructor(private readonly profiles: ReaderProfileRepository) {
    super();
  }

  async execute(input: GetReaderProfileInput): Promise<ReaderProfileView> {
    const userId = UserId.fromString(input.userId);
    const profile = (await this.profiles.find(userId)) ?? ReaderProfile.byDefault(userId);

    return toReaderProfileView(profile);
  }
}
