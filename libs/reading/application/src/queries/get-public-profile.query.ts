import { type Clock, Query } from '@owned/domain-driven-design-application';
import { type Affinity, affinityBetween } from '@owned/reading-domain';

import type { PublicProfileReader, RatedBook } from '../ports/public-profile-reader';
import type { ReaderProfileRepository } from '../ports/reader-profile.repository';
import type { ReadingGoals } from '../ports/reading-goals';
import { findGoalProgress } from '../services/goal-progress';
import { findVisibleReader } from '../services/visible-reader';
import type { AffinityView, PublicProfileView } from '../views/public-profile-view';

export interface GetPublicProfileInput {
  viewerId: string;
  username: string;
}

export class GetPublicProfileQuery extends Query<GetPublicProfileInput, PublicProfileView> {
  constructor(
    private readonly readers: PublicProfileReader,
    private readonly profiles: ReaderProfileRepository,
    private readonly goals: ReadingGoals,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ viewerId, username }: GetPublicProfileInput): Promise<PublicProfileView> {
    const { reader, profile, viewer, isOwn } = await findVisibleReader(
      this.readers,
      this.profiles,
      username,
      viewerId,
    );
    const year = this.clock.now().getUTCFullYear();
    const goal = await findGoalProgress(this.goals, reader.userId, year);

    return {
      username: reader.username,
      name: reader.name,
      avatar: profile.avatar.toPrimitives(),
      memberSince: reader.memberSince,
      isPublic: profile.isPublic,
      isOwn,
      ...(await this.readers.findBooks(reader.userId)),
      affinity: isOwn
        ? undefined
        : toAffinityView(
            affinityBetween(await this.readers.findSharedRatings(reader.userId, viewer)),
          ),
      ...(goal && { goal: { year, ...goal } }),
    };
  }
}

function toAffinityView(affinity: Affinity<RatedBook> | undefined): AffinityView | undefined {
  if (!affinity) {
    return undefined;
  }

  const toView = ({ book, theirs, mine }: Affinity<RatedBook>['agreed'][number]) => ({
    ...book,
    theirs,
    mine,
  });

  return {
    percent: affinity.percent,
    commonCount: affinity.commonCount,
    agreed: affinity.agreed.map(toView),
    disagreed: affinity.disagreed.map(toView),
  };
}
