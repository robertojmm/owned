import type { Nullish } from '@owned/custom-types';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { ReviewRepository } from '@owned/reading-application';
import { Review } from '@owned/reading-domain';
import type { BookId, UserId } from '@owned/shared-kernel';

export class KyselyReviewRepository extends ReviewRepository {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async find(userId: UserId, bookId: BookId): Promise<Nullish<Review>> {
    const row = await this.uow.db
      .selectFrom('review')
      .select(['text', 'hasSpoilers'])
      .where('userId', '=', userId.toPrimitives())
      .where('bookId', '=', bookId.toPrimitives())
      .executeTakeFirst();

    return row && Review.create(row.text, row.hasSpoilers);
  }

  async save(userId: UserId, bookId: BookId, { text, hasSpoilers }: Review): Promise<void> {
    await this.uow.db
      .insertInto('review')
      .values({ userId: userId.toPrimitives(), bookId: bookId.toPrimitives(), text, hasSpoilers })
      .onConflict(conflict =>
        conflict
          .columns(['userId', 'bookId'])
          .doUpdateSet({ text, hasSpoilers, updatedAt: new Date() }),
      )
      .execute();
  }

  async remove(userId: UserId, bookId: BookId): Promise<void> {
    await this.uow.db
      .deleteFrom('review')
      .where('userId', '=', userId.toPrimitives())
      .where('bookId', '=', bookId.toPrimitives())
      .execute();
  }
}
