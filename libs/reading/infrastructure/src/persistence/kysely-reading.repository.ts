import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { ReadingRepository } from '@owned/reading-application';
import { Rating, Reading, ReadingHistory } from '@owned/reading-domain';
import { BookId, type UserId } from '@owned/shared-kernel';
import type { ReadingJournal } from '@owned/sync-journal';

export class KyselyReadingRepository extends ReadingRepository {
  constructor(
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly journal: ReadingJournal,
  ) {
    super();
  }

  async findForUpdate(userId: UserId, bookId: BookId): Promise<ReadingHistory> {
    await this.journal.lock(userId.toPrimitives());
    const [history] = await this.find(userId, [bookId.toPrimitives()]);

    return history ?? new ReadingHistory(bookId);
  }

  async findOfOwnedBooks(userId: UserId): Promise<ReadingHistory[]> {
    const owned = await this.uow.db
      .selectFrom('ownedBook')
      .innerJoin('reading', join =>
        join
          .onRef('reading.userId', '=', 'ownedBook.userId')
          .onRef('reading.bookId', '=', 'ownedBook.bookId'),
      )
      .select('reading.bookId')
      .distinct()
      .where('ownedBook.userId', '=', userId.toPrimitives())
      .execute();

    return this.find(
      userId,
      owned.map(({ bookId }) => bookId),
    );
  }

  async save(userId: UserId, history: ReadingHistory): Promise<void> {
    const owner = { userId: userId.toPrimitives(), bookId: history.bookId.toPrimitives() };
    const readings = history.readings.map(reading => reading.toPrimitives());
    const finishedFirst = readings.sort((a, b) => Number(b.isFinished) - Number(a.isFinished));

    await this.uow.run(async () => {
      await this.uow.db
        .deleteFrom('reading')
        .where('userId', '=', owner.userId)
        .where('bookId', '=', owner.bookId)
        .$if(readings.length > 0, query =>
          query.where(
            'id',
            'not in',
            readings.map(({ id }) => id),
          ),
        )
        .execute();

      for (const {
        id,
        isFinished,
        startedOn = null,
        finishedOn = null,
        page = null,
        pages = null,
      } of finishedFirst) {
        await this.uow.db
          .insertInto('reading')
          .values({ ...owner, id, isFinished, startedOn, finishedOn, page, pages })
          .onConflict(conflict =>
            conflict
              .columns(['userId', 'bookId', 'id'])
              .doUpdateSet({
                isFinished,
                startedOn,
                finishedOn,
                page,
                pages,
                updatedAt: sql`now()`,
              })
              .where(
                sql<boolean>`(reading.is_finished, reading.started_on, reading.finished_on, reading.page, reading.pages) is distinct from (excluded.is_finished, excluded.started_on, excluded.finished_on, excluded.page, excluded.pages)`,
              ),
          )
          .execute();
      }

      await this.saveRating(owner, history.rating?.toPrimitives());

      if (!history.isRead) {
        await this.uow.db
          .deleteFrom('review')
          .where('userId', '=', owner.userId)
          .where('bookId', '=', owner.bookId)
          .execute();
      }
      this.journal.touch(owner.userId, owner.bookId);
    });
  }

  private async saveRating(
    owner: { userId: string; bookId: string },
    stars: number | undefined,
  ): Promise<void> {
    if (stars === undefined) {
      await this.uow.db
        .deleteFrom('rating')
        .where('userId', '=', owner.userId)
        .where('bookId', '=', owner.bookId)
        .execute();

      return;
    }

    await this.uow.db
      .insertInto('rating')
      .values({ ...owner, stars })
      .onConflict(conflict =>
        conflict
          .columns(['userId', 'bookId'])
          .doUpdateSet({ stars, updatedAt: sql`now()` })
          .where(sql<boolean>`rating.stars is distinct from excluded.stars`),
      )
      .execute();
  }

  private async find(userId: UserId, bookIds: string[]): Promise<ReadingHistory[]> {
    if (bookIds.length === 0) {
      return [];
    }

    const readings = await this.uow.db
      .selectFrom('reading')
      .select([
        'id',
        'bookId',
        'isFinished',
        sql<string | null>`started_on::text`.as('startedOn'),
        sql<string | null>`finished_on::text`.as('finishedOn'),
        'page',
        'pages',
      ])
      .where('userId', '=', userId.toPrimitives())
      .where('bookId', 'in', bookIds)
      .orderBy('createdAt')
      .orderBy('id')
      .execute();
    const ratings = await this.uow.db
      .selectFrom('rating')
      .select(['bookId', 'stars'])
      .where('userId', '=', userId.toPrimitives())
      .where('bookId', 'in', bookIds)
      .execute();
    const stars = new Map(ratings.map(rating => [rating.bookId, rating.stars]));
    const bookIdsWithReadings = [...new Set(readings.map(({ bookId }) => bookId))];

    return bookIdsWithReadings.map(id => {
      const rating = stars.get(id);

      return new ReadingHistory(
        BookId.fromString(id),
        readings
          .filter(({ bookId }) => bookId === id)
          .map(({ id, isFinished, startedOn, finishedOn, page, pages }) =>
            Reading.fromPrimitives({
              id,
              isFinished,
              startedOn: startedOn ?? undefined,
              finishedOn: finishedOn ?? undefined,
              page: page ?? undefined,
              pages: pages ?? undefined,
            }),
          ),
        rating === undefined ? undefined : Rating.fromNumber(rating),
      );
    });
  }
}
