import { randomUUID } from 'node:crypto';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  type ReportableReview,
  type ReviewReport,
  ReviewReports,
} from '@owned/reading-application';

export class KyselyReviewReports extends ReviewReports {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async findReportable(reviewId: string): Promise<ReportableReview | undefined> {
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

  async save({ reviewId, reporterId, reason, detail }: ReviewReport): Promise<boolean> {
    const { numInsertedOrUpdatedRows } = await this.uow.db
      .insertInto('reviewReport')
      .values({ id: randomUUID(), reviewId, reporterId, reason, detail })
      .onConflict(conflict => conflict.columns(['reviewId', 'reporterId']).doNothing())
      .executeTakeFirst();

    return Number(numInsertedOrUpdatedRows ?? 0) > 0;
  }
}
