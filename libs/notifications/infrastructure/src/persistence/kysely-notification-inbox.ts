import { sql } from 'kysely';

import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import {
  type InboxItem,
  type Notice,
  type NoticeKind,
  NotificationInbox,
  type ReviewRule,
} from '@owned/notifications-application';
import { Avatar } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

export class KyselyNotificationInbox extends NotificationInbox {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async add(notice: Notice): Promise<string> {
    const { id } = await this.uow.db
      .insertInto('notification')
      .values({
        userId: notice.userId,
        kind: notice.kind,
        groupKey: notice.key,
        actorId: notice.actorId ?? null,
        reviewId: notice.reviewId ?? null,
        bookId: notice.bookId ?? null,
        year: notice.year ?? null,
        rule: notice.rule ?? null,
        explanation: notice.explanation ?? null,
      })
      .onConflict(conflict =>
        conflict.columns(['userId', 'kind', 'groupKey']).doUpdateSet({
          count: sql`case when notification.read_at is null then notification.count + 1 else 1 end`,
          readAt: null,
          rule: sql`excluded.rule`,
          explanation: sql`excluded.explanation`,
          updatedAt: sql`now()`,
        }),
      )
      .returning('id')
      .executeTakeFirstOrThrow();

    return id;
  }

  async withdraw({ userId, kind, key }: Pick<Notice, 'userId' | 'kind' | 'key'>): Promise<void> {
    await this.uow.db
      .updateTable('notification')
      .set({ count: sql`notification.count - 1` })
      .where('userId', '=', userId)
      .where('kind', '=', kind)
      .where('groupKey', '=', key)
      .where('readAt', 'is', null)
      .execute();
    await this.uow.db
      .deleteFrom('notification')
      .where('userId', '=', userId)
      .where('kind', '=', kind)
      .where('groupKey', '=', key)
      .where('count', '<=', 0)
      .execute();
  }

  async find(id: string): Promise<InboxItem | undefined> {
    const [item] = await this.select().where('notification.id', '=', id).execute();

    return item && toItem(item);
  }

  async list(userId: string, since: Date, limit: number): Promise<InboxItem[]> {
    const rows = await this.select()
      .where('notification.userId', '=', userId)
      .where('notification.updatedAt', '>=', since)
      .orderBy('notification.updatedAt', 'desc')
      .limit(limit)
      .execute();

    return rows.map(toItem);
  }

  async countUnread(userId: string, since: Date): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('notification')
      .select(sql<number>`count(*)::int`.as('count'))
      .where('userId', '=', userId)
      .where('readAt', 'is', null)
      .where('updatedAt', '>=', since)
      .executeTakeFirstOrThrow();

    return count;
  }

  async markAllRead(userId: string): Promise<void> {
    await this.uow.db
      .updateTable('notification')
      .set({ readAt: sql`now()` })
      .where('userId', '=', userId)
      .where('readAt', 'is', null)
      .execute();
  }

  async forgetBefore(date: Date): Promise<number> {
    const { numDeletedRows } = await this.uow.db
      .deleteFrom('notification')
      .where('updatedAt', '<', date)
      .executeTakeFirst();

    return Number(numDeletedRows);
  }

  async findAdminIds(): Promise<string[]> {
    const rows = await this.uow.db
      .selectFrom('user')
      .select('id')
      .where('role', '=', 'admin')
      .where(({ or, eb }) => or([eb('banned', 'is', null), eb('banned', '=', false)]))
      .execute();

    return rows.map(({ id }) => id);
  }

  async findCuratorIds(): Promise<string[]> {
    const rows = await this.uow.db
      .selectFrom('user')
      .select('id')
      .where(
        sql<boolean>`string_to_array(coalesce("user".role, ''), ',') && array['admin', 'reviewer']`,
      )
      .where(({ or, eb }) => or([eb('banned', 'is', null), eb('banned', '=', false)]))
      .execute();

    return rows.map(({ id }) => id);
  }

  private select() {
    return this.uow.db
      .selectFrom('notification')
      .leftJoin('user as actor', 'actor.id', 'notification.actorId')
      .leftJoin('readerProfile as profile', 'profile.userId', 'notification.actorId')
      .leftJoin('review', 'review.id', 'notification.reviewId')
      .leftJoin('book', join =>
        join.on(({ eb, ref }) =>
          eb('book.id', '=', eb.fn.coalesce('notification.bookId', ref('review.bookId'))),
        ),
      )
      .select([
        'notification.id',
        'notification.userId',
        'notification.kind',
        'notification.count',
        'notification.updatedAt',
        'notification.readAt',
        'notification.year',
        'notification.rule',
        'notification.explanation',
        'notification.actorId',
        'actor.username',
        'actor.displayUsername',
        'profile.avatarStyle',
        'profile.avatarSeed',
        sql<boolean>`coalesce(profile.is_public, false) and actor.username is not null and coalesce(actor.banned, false) = false`.as(
          'isActorShown',
        ),
        'book.id as bookId',
        'book.title as bookTitle',
      ]);
  }
}

interface ItemRow {
  id: string;
  userId: string;
  kind: string;
  count: number;
  updatedAt: Date;
  readAt: Date | null;
  year: number | null;
  rule: string | null;
  explanation: string | null;
  actorId: string | null;
  username?: string | null;
  displayUsername?: string | null;
  avatarStyle: string | null;
  avatarSeed: string | null;
  isActorShown: boolean;
  bookId: string | null;
  bookTitle: string | null;
}

function toItem(row: ItemRow): InboxItem {
  return {
    id: row.id,
    userId: row.userId,
    kind: row.kind as NoticeKind,
    count: row.count,
    at: row.updatedAt,
    isRead: row.readAt !== null,
    ...(row.actorId &&
      row.isActorShown && {
        actor: {
          username: row.username ?? '',
          name: row.displayUsername || row.username || '',
          avatar: (row.avatarStyle && row.avatarSeed
            ? Avatar.create(row.avatarStyle, row.avatarSeed)
            : Avatar.byDefault(UserId.fromString(row.actorId))
          ).toPrimitives(),
        },
      }),
    ...(row.bookId && row.bookTitle && { book: { id: row.bookId, title: row.bookTitle } }),
    ...(row.year !== null && { year: row.year }),
    ...(row.rule && { rule: row.rule as ReviewRule }),
    ...(row.explanation && { explanation: row.explanation }),
  };
}
