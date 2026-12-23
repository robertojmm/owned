import { type ModeratedReview, ModeratedReviews } from '@owned/admin-application';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

export class KyselyModeratedReviews extends ModeratedReviews {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async find(userId: string, bookId: string): Promise<ModeratedReview | undefined> {
    const row = await this.uow.db
      .selectFrom('review')
      .innerJoin('user', 'user.id', 'review.userId')
      .innerJoin('book', 'book.id', 'review.bookId')
      .select(['user.displayUsername', 'user.username', 'user.name', 'book.title'])
      .where('review.userId', '=', userId)
      .where('review.bookId', '=', bookId)
      .executeTakeFirst();

    return (
      row && {
        username: row.displayUsername ?? row.username ?? row.name,
        bookTitle: row.title,
      }
    );
  }

  async findReported(reviewId: string): Promise<ModeratedReview | undefined> {
    const row = await this.uow.db
      .selectFrom('review')
      .innerJoin('user', 'user.id', 'review.userId')
      .innerJoin('book', 'book.id', 'review.bookId')
      .select(['user.displayUsername', 'user.username', 'user.name', 'book.title'])
      .where('review.id', '=', reviewId)
      .where(({ exists, selectFrom }) =>
        exists(
          selectFrom('reviewReport')
            .select('reviewReport.id')
            .whereRef('reviewReport.reviewId', '=', 'review.id')
            .where('reviewReport.dismissedAt', 'is', null),
        ),
      )
      .executeTakeFirst();

    return (
      row && {
        username: row.displayUsername ?? row.username ?? row.name,
        bookTitle: row.title,
      }
    );
  }

  async dismissReports(reviewId: string, now: Date): Promise<void> {
    await this.uow.db
      .updateTable('reviewReport')
      .set({ dismissedAt: now })
      .where('reviewId', '=', reviewId)
      .where('dismissedAt', 'is', null)
      .execute();
  }

  async remove(userId: string, bookId: string): Promise<void> {
    await this.uow.db
      .deleteFrom('review')
      .where('userId', '=', userId)
      .where('bookId', '=', bookId)
      .execute();
  }
}
