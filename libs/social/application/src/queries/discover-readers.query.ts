import { Query } from '@owned/domain-driven-design-application';
import { affinityBetween } from '@owned/reading-domain';

import type { Discovery, RatedInCommon } from '../ports/discovery';
import type { DiscoveryView, SimilarReaderView } from '../views/social-views';

export const MIN_SIMILAR_PERCENT = 70;
export const SIMILAR_READERS_SHOWN = 5;
export const RECOMMENDATIONS_SHOWN = 10;

export class DiscoverReadersQuery extends Query<{ viewerId: string }, DiscoveryView> {
  constructor(private readonly discovery: Discovery) {
    super();
  }

  async execute({ viewerId }: { viewerId: string }): Promise<DiscoveryView> {
    const byReader = new Map<string, RatedInCommon[]>();

    for (const rated of await this.discovery.findRatedInCommon(viewerId)) {
      byReader.set(rated.readerId, [...(byReader.get(rated.readerId) ?? []), rated]);
    }

    const followedIds = await this.discovery.findFollowedIds(viewerId);
    const similar: (SimilarReaderView & { readerId: string })[] = [];

    for (const [readerId, rated] of byReader) {
      const affinity = affinityBetween(
        rated.map(({ bookId, theirs, mine }) => ({ book: bookId, theirs, mine })),
      );

      if (!rated[0].isFollowed && affinity && affinity.percent >= MIN_SIMILAR_PERCENT) {
        similar.push({
          readerId,
          reader: rated[0].reader,
          percent: affinity.percent,
          commonCount: affinity.commonCount,
        });
      }
    }

    similar.sort(
      (one, other) => other.percent - one.percent || other.commonCount - one.commonCount,
    );
    const sources = [...followedIds, ...similar.map(({ readerId }) => readerId)];

    return {
      similar: similar
        .slice(0, SIMILAR_READERS_SHOWN)
        .map(({ reader, percent, commonCount }) => ({ reader, percent, commonCount })),
      recommendations:
        sources.length > 0
          ? await this.discovery.findRecommendations(viewerId, sources, RECOMMENDATIONS_SHOWN)
          : [],
    };
  }
}
