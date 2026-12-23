import type { ActivityItem } from '../ports/activity-reader';
import type { Recommendation } from '../ports/discovery';
import type { FollowList, ReaderCard } from '../ports/follows';

export interface FollowStatusView {
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  isOwn: boolean;
}

export interface FollowsView {
  following: FollowList;
  followers: FollowList;
}

export interface ActivityPageView {
  items: ActivityItem[];
  nextBefore?: Date;
}

export interface SimilarReaderView {
  reader: ReaderCard;
  percent: number;
  commonCount: number;
}

export interface DiscoveryView {
  similar: SimilarReaderView[];
  recommendations: Recommendation[];
}
