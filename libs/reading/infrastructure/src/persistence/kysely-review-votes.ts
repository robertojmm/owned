import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { ReviewVotes, type VotableReview } from '@owned/reading-application';

export class KyselyReviewVotes extends ReviewVotes {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findVotable(reviewId: string): Promise<VotableReview | undefined> {
    const row = await this.uow.db
      .selectFrom('review')
      .innerJoin('book', 'book.id', 'review.bookId')
      .innerJoin('user', 'user.id', 'review.userId')
      .select('review.userId')
      .where('review.id', '=', reviewId)
      .where('book.ownerId', 'is', null)
      .where(({ or, eb }) => or([eb('user.banned', 'is', null), eb('user.banned', '=', false)]))
      .executeTakeFirst();

    return row && { authorId: row.userId };
  }

  async vote(reviewId: string, voterId: string): Promise<boolean> {
    const { numInsertedOrUpdatedRows } = await this.uow.db
      .insertInto('reviewVote')
      .values({ reviewId, voterId })
      .onConflict(conflict => conflict.doNothing())
      .executeTakeFirst();

    return Number(numInsertedOrUpdatedRows ?? 0) > 0;
  }

  async unvote(reviewId: string, voterId: string): Promise<boolean> {
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('reviewVote')
      .where('reviewId', '=', reviewId)
      .where('voterId', '=', voterId)
      .executeTakeFirst();

    return Number(numDeletedRows) > 0;
  }
}
