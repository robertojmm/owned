import type { Nullish } from '@owned/custom-types';
import type { ReviewPrimitives, SharedRating } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

export interface PublicReader {
  userId: UserId;
  username: string;
  name: string;
  memberSince: Date;
}

export interface ProfileBook {
  bookId: string;
  title: string;
  authors: readonly string[];
  coverUrl: Nullish<string>;
  rating: Nullish<number>;
  review: Nullish<ReviewPrimitives>;
}

export interface RatedBook {
  bookId: string;
  title: string;
}

export interface ReaderBooks {
  ownedCount: number;
  readCount: number;
  reading: ProfileBook[];
  read: ProfileBook[];
}

export abstract class PublicProfileReader {
  abstract findReader(username: string): Promise<Nullish<PublicReader>>;
  abstract findBooks(userId: UserId): Promise<ReaderBooks>;
  abstract findSharedRatings(ownerId: UserId, viewerId: UserId): Promise<SharedRating<RatedBook>[]>;
}
