import type { Nullish } from '@owned/custom-types';
import type { AvatarPrimitives } from '@owned/reading-domain';
import type { BookId, UserId } from '@owned/shared-kernel';

export interface ReaderSummary {
  username: string;
  name: string;
  avatar: AvatarPrimitives;
}

export interface BookReader extends ReaderSummary {
  rating: Nullish<number>;
}

export interface BookReaders {
  reading: BookReader[];
  read: BookReader[];
  readingCount: number;
  readCount: number;
}

export interface BookReview {
  id: string;
  author: Nullish<ReaderSummary>;
  rating: Nullish<number>;
  text: string;
  hasSpoilers: boolean;
  writtenAt: Date;
  helpfulCount: number;
  isHelpful: boolean;
}

export abstract class BookReadersReader {
  abstract isVisible(bookId: BookId, viewerId: UserId): Promise<boolean>;
  abstract findReaders(bookId: BookId, viewerId: UserId, limit: number): Promise<BookReaders>;
  abstract findReviews(bookId: BookId, viewerId: UserId, limit: number): Promise<BookReview[]>;
  abstract countHelpful(bookId: BookId, authorId: UserId): Promise<number>;
}
