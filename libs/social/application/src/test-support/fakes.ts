import type { Nullish } from '@owned/custom-types';

import { type ActivityItem, ActivityReader, type ActivitySearch } from '../ports/activity-reader';
import { Discovery, type RatedInCommon, type Recommendation } from '../ports/discovery';
import { type FollowList, Follows, type KnownReader } from '../ports/follows';

export class InMemoryFollows extends Follows {
  readonly readers = new Map<string, KnownReader>();
  readonly edges = new Set<string>();

  add(username: string, isPublic = true): KnownReader {
    const reader = {
      userId: `id-${username}`,
      username,
      name: username,
      avatar: { style: 'lorelei' as const, seed: username },
      isPublic,
    };
    this.readers.set(username, reader);

    return reader;
  }

  async findReader(username: string): Promise<Nullish<KnownReader>> {
    return this.readers.get(username);
  }

  async follow(followerId: string, followedId: string): Promise<void> {
    this.edges.add(`${followerId}>${followedId}`);
  }

  async unfollow(followerId: string, followedId: string): Promise<void> {
    this.edges.delete(`${followerId}>${followedId}`);
  }

  async isFollowing(followerId: string, followedId: string): Promise<boolean> {
    return this.edges.has(`${followerId}>${followedId}`);
  }

  async countFollowing(userId: string): Promise<number> {
    return [...this.edges].filter(edge => edge.startsWith(`${userId}>`)).length;
  }

  async countFollowers(userId: string): Promise<number> {
    return [...this.edges].filter(edge => edge.endsWith(`>${userId}`)).length;
  }

  async listFollowing(userId: string): Promise<FollowList> {
    return this.list(
      edge => edge.startsWith(`${userId}>`),
      edge => edge.split('>')[1],
    );
  }

  async listFollowers(userId: string): Promise<FollowList> {
    return this.list(
      edge => edge.endsWith(`>${userId}`),
      edge => edge.split('>')[0],
    );
  }

  private list(matches: (edge: string) => boolean, other: (edge: string) => string): FollowList {
    const ids = [...this.edges].filter(matches).map(other);
    const readers = [...this.readers.values()].filter(({ userId }) => ids.includes(userId));
    const shown = readers
      .filter(({ isPublic }) => isPublic)
      .map(({ username, name, avatar }) => ({ username, name, avatar }));

    return { shown, hiddenCount: ids.length - shown.length };
  }
}

export class InMemoryActivityReader extends ActivityReader {
  items: ActivityItem[] = [];
  readonly searches: ActivitySearch[] = [];

  async find(search: ActivitySearch): Promise<ActivityItem[]> {
    this.searches.push(search);

    return this.items
      .filter(({ at }) => at >= search.since && (!search.before || at < search.before))
      .slice(0, search.limit);
  }
}

export class InMemoryDiscovery extends Discovery {
  rated: RatedInCommon[] = [];
  followedIds: string[] = [];
  recommendations: Recommendation[] = [];
  readonly askedFor: string[][] = [];

  async findRatedInCommon(): Promise<RatedInCommon[]> {
    return this.rated;
  }

  async findFollowedIds(): Promise<string[]> {
    return this.followedIds;
  }

  async findRecommendations(
    _viewerId: string,
    readerIds: string[],
    limit: number,
  ): Promise<Recommendation[]> {
    this.askedFor.push(readerIds);

    return this.recommendations.slice(0, limit);
  }
}
