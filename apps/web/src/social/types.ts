import type { Avatar } from '../profile/types';
import type { Review } from '../reading/types';

export interface ReaderCard {
  username: string;
  name: string;
  avatar: Avatar;
}

export interface FollowStatus {
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  isOwn: boolean;
}

export interface FollowList {
  shown: ReaderCard[];
  hiddenCount: number;
}

export interface Follows {
  following: FollowList;
  followers: FollowList;
}

export interface Activity {
  reader: ReaderCard;
  book: { id: string; title: string; authors: string[]; coverUrl?: string };
  status: 'reading' | 'finished';
  percent?: number;
  rating?: number;
  review?: Review;
  at: string;
}

export interface ActivityPage {
  items: Activity[];
  nextBefore?: string;
}

export interface SimilarReader {
  reader: ReaderCard;
  percent: number;
  commonCount: number;
}

export interface Recommendation {
  book: Activity['book'];
  raters: ReaderCard[];
  raterCount: number;
  average: number;
}

export interface Discovery {
  similar: SimilarReader[];
  recommendations: Recommendation[];
}
