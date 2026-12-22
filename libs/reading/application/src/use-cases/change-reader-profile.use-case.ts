import { UseCase } from '@owned/domain-driven-design-application';
import { Avatar, ReaderProfile } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import type { ReaderProfileRepository } from '../ports/reader-profile.repository';
import { type ReaderProfileView, toReaderProfileView } from '../views/reader-profile-view';

export interface ChangeReaderProfileInput {
  userId: string;
  avatar: { style: string; seed: string };
  isPublic: boolean;
}

export class ChangeReaderProfileUseCase extends UseCase<
  ChangeReaderProfileInput,
  ReaderProfileView
> {
  constructor(private readonly profiles: ReaderProfileRepository) {
    super();
  }

  async execute(input: ChangeReaderProfileInput): Promise<ReaderProfileView> {
    const userId = UserId.fromString(input.userId);
    const avatar = Avatar.create(input.avatar.style, input.avatar.seed);
    const current = (await this.profiles.find(userId)) ?? ReaderProfile.byDefault(userId);
    const withAvatar = current.withAvatar(avatar);
    const changed = input.isPublic ? withAvatar.shown() : withAvatar.hidden();

    await this.profiles.save(changed);

    return toReaderProfileView(changed);
  }
}
