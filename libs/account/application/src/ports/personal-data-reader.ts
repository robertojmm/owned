import type { Nullish } from '@owned/custom-types';
import type { UserId } from '@owned/shared-kernel';

export interface BookData {
  bookId: string;
  title: string;
  authors: string[];
}

export interface CollectionEntryData {
  bookId: string | null;
  isbn: string | null;
  title: string | null;
  authors: string[];
  editionTitle: string | null;
  publisher: string | null;
  publishedYear: number | null;
  isAddedByHand: boolean;
  formats: string[] | null;
  addedAt: Date;
}

export interface ReadingData extends BookData {
  isFinished: boolean;
  startedOn: string | null;
  finishedOn: string | null;
  page?: number | null;
  pages?: number | null;
}

export interface RatingData extends BookData {
  stars: number;
  ratedAt: Date;
}

export interface ReviewData extends BookData {
  text: string;
  hasSpoilers: boolean;
  writtenAt: Date;
  updatedAt: Date;
}

export interface ReadingGoalData {
  year: number;
  target: number;
}

export interface FollowData {
  username: string;
  followedAt: Date;
}

export interface InvitationData {
  createdAt: Date;
  expiresAt: Date;
  usedAt: Date | null;
  joinedAs: string | null;
}

export interface SuggestionData {
  kind: string;
  bookId: string;
  title: string;
  isbn: string | null;
  changes: object;
  comment: string | null;
  outcome: string | null;
  reason: string | null;
  suggestedAt: Date;
  resolvedAt: Date | null;
}

export interface PersonalData {
  account: { username: string; name: string; memberSince: Date };
  profile: Nullish<{ avatarStyle: string; avatarSeed: string; isPublic: boolean }>;
  sharesWishList: boolean;
  owned: CollectionEntryData[];
  wanted: CollectionEntryData[];
  readings: ReadingData[];
  ratings: RatingData[];
  reviews: ReviewData[];
  goals: ReadingGoalData[];
  following: FollowData[];
  suggestions: SuggestionData[];
  invitedBy: string | null;
  invitations: InvitationData[];
}

export abstract class PersonalDataReader {
  abstract read(userId: UserId): Promise<Nullish<PersonalData>>;
}
