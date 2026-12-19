import type { Nullish } from '@owned/custom-types';
import { NotFoundException, Query } from '@owned/domain-driven-design-application';
import { MAX_RATING } from '@owned/reading-domain';
import { BookId, UserId } from '@owned/shared-kernel';

import type { ReadingStatsReader } from '../ports/reading-stats-reader';

export interface GetReadingStatsInput {
  userId: string;
  bookId: string;
}

export interface ReadingStatsView {
  averageRating: Nullish<number>;
  ratingCount: number;
  ratings: number[];
  readingCount: number;
  readCount: number;
}

export class GetReadingStatsQuery extends Query<GetReadingStatsInput, ReadingStatsView> {
  constructor(private readonly stats: ReadingStatsReader) {
    super();
  }

  async execute(input: GetReadingStatsInput): Promise<ReadingStatsView> {
    const counts = await this.stats.find(
      BookId.fromString(input.bookId),
      UserId.fromString(input.userId),
    );

    if (!counts) {
      throw new NotFoundException('Book', input.bookId);
    }

    const ratings = Array.from(
      { length: MAX_RATING },
      (_, index) => counts.ratings.get(index + 1) ?? 0,
    );
    const ratingCount = ratings.reduce((total, count) => total + count, 0);
    const stars = ratings.reduce((total, count, index) => total + count * (index + 1), 0);

    return {
      averageRating: ratingCount > 0 ? Math.round((stars / ratingCount) * 10) / 10 : undefined,
      ratingCount,
      ratings,
      readingCount: counts.readingCount,
      readCount: counts.readCount,
    };
  }
}
