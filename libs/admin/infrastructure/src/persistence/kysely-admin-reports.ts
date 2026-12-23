import { sql } from 'kysely';

import {
  AdminReports,
  type Figures,
  type Page,
  type PageRequest,
  type ReaderRow,
  type ReportedReviewRow,
  type ReportRow,
  type ReviewRow,
  type WeekCount,
} from '@owned/admin-application';
import { DEMO_ROLE } from '@owned/auth';
import type { Database } from '@owned/database';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

const notDemo = sql`coalesce(u.role, '') not like ${`%${DEMO_ROLE}%`}`;

function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, character => `\\${character}`)}%`;
}

export class KyselyAdminReports extends AdminReports {
  constructor(private readonly uow: KyselyUnitOfWork<Database>) {
    super();
  }

  async figures(now: Date): Promise<Figures> {
    const weekAgo = new Date(now.getTime() - 7 * ONE_DAY_IN_MS);
    const monthAgo = new Date(now.getTime() - 30 * ONE_DAY_IN_MS);
    const { rows } = await sql<Record<keyof Figures, string | number>>`
      select
        (select count(*) from "user" u where ${notDemo}) as reader_count,
        (select count(*) from "user" u where not (${notDemo})) as demo_count,
        (select count(*) from "user" u where ${notDemo} and coalesce(u.banned, false)) as banned_count,
        (select count(distinct s.user_id) from session s join "user" u on u.id = s.user_id
          where ${notDemo} and s.updated_at >= ${weekAgo}) as active_last_week,
        (select count(distinct s.user_id) from session s join "user" u on u.id = s.user_id
          where ${notDemo} and s.updated_at >= ${monthAgo}) as active_last_month,
        (select count(*) from book where owner_id is null) as catalog_book_count,
        (select count(*) from (
          select isbn from owned_book where book_id is null
          union select isbn from wanted_book where book_id is null
        ) pending) as pending_book_count,
        (select count(*) from reader_profile p join "user" u on u.id = p.user_id
          where ${notDemo} and p.is_public) as public_profile_count,
        (select count(*) from review r join "user" u on u.id = r.user_id where ${notDemo}) as review_count,
        (select count(distinct review_id) from review_report where dismissed_at is null)
          as pending_report_count
    `.execute(this.uow.db);
    const row = rows[0] as Record<keyof Figures, string | number>;

    return Object.fromEntries(
      Object.entries(row).map(([key, value]) => [key, Number(value)]),
    ) as unknown as Figures;
  }

  async signUpsByWeek(since: Date): Promise<WeekCount[]> {
    const { rows } = await sql<{ weekStart: string; count: string | number }>`
      select to_char(date_trunc('week', u.created_at at time zone 'UTC'), 'YYYY-MM-DD') as week_start,
        count(*) as count
      from "user" u
      where ${notDemo} and u.created_at >= ${since}
      group by 1
      order by 1
    `.execute(this.uow.db);

    return rows.map(({ weekStart, count }) => ({ weekStart, count: Number(count) }));
  }

  async readers(search: string, { offset, limit }: PageRequest): Promise<Page<ReaderRow>> {
    const matches = search
      ? sql`and (lower(u.username) like ${likePattern(search)} or lower(u.name) like ${likePattern(search)})`
      : sql``;
    const { rows } = await sql<{
      userId: string;
      username: string | null;
      displayUsername: string | null;
      name: string;
      role: string | null;
      banned: boolean | null;
      banReason: string | null;
      createdAt: Date;
      lastActiveAt: Date | null;
      isPublic: boolean | null;
      ownedCount: string | number;
      readCount: string | number;
      reviewCount: string | number;
      total: string | number;
    }>`
      select u.id as user_id, u.username, u.display_username, u.name, u.role, u.banned,
        u.ban_reason, u.created_at,
        (select max(s.updated_at) from session s where s.user_id = u.id) as last_active_at,
        (select p.is_public from reader_profile p where p.user_id = u.id) as is_public,
        (select count(*) from owned_book o where o.user_id = u.id) as owned_count,
        (select count(distinct r.book_id) from reading r where r.user_id = u.id and r.is_finished)
          as read_count,
        (select count(*) from review v where v.user_id = u.id) as review_count,
        count(*) over () as total
      from "user" u
      where ${notDemo} ${matches}
      order by u.created_at desc, u.id
      offset ${offset} limit ${limit}
    `.execute(this.uow.db);

    return {
      total: Number(rows[0]?.total ?? 0),
      rows: rows.map(row => ({
        userId: row.userId,
        username: row.displayUsername ?? row.username ?? row.name,
        name: row.name,
        role: row.role ?? '',
        isBanned: row.banned ?? false,
        banReason: row.banReason,
        createdAt: new Date(row.createdAt),
        lastActiveAt: row.lastActiveAt ? new Date(row.lastActiveAt) : null,
        isPublic: row.isPublic ?? false,
        ownedCount: Number(row.ownedCount),
        readCount: Number(row.readCount),
        reviewCount: Number(row.reviewCount),
      })),
    };
  }

  async pendingReportCount(): Promise<number> {
    const { count } = await this.uow.db
      .selectFrom('reviewReport')
      .select(({ fn }) => fn.count<string>('reviewId').distinct().as('count'))
      .where('dismissedAt', 'is', null)
      .executeTakeFirstOrThrow();

    return Number(count);
  }

  async reportedReviews({ offset, limit }: PageRequest): Promise<Page<ReportedReviewRow>> {
    const { rows } = await sql<{
      reviewId: string;
      userId: string;
      username: string | null;
      displayUsername: string | null;
      name: string;
      banned: boolean | null;
      bookId: string;
      bookTitle: string;
      text: string;
      hasSpoilers: boolean;
      updatedAt: Date;
      total: string | number;
    }>`
      select r.id as review_id, r.user_id, u.username, u.display_username, u.name, u.banned,
        r.book_id, b.title as book_title, r.text, r.has_spoilers, r.updated_at,
        count(*) over () as total
      from review r
      join "user" u on u.id = r.user_id
      join book b on b.id = r.book_id
      join (
        select review_id, max(created_at) as last_reported_at
        from review_report where dismissed_at is null group by review_id
      ) pending on pending.review_id = r.id
      order by pending.last_reported_at desc, r.id
      offset ${offset} limit ${limit}
    `.execute(this.uow.db);
    const reports = rows.length
      ? await this.uow.db
          .selectFrom('reviewReport')
          .innerJoin('user', 'user.id', 'reviewReport.reporterId')
          .select([
            'reviewReport.reviewId',
            'reviewReport.reason',
            'reviewReport.detail',
            'reviewReport.createdAt',
            'user.username',
            'user.displayUsername',
            'user.name',
          ])
          .where(
            'reviewReport.reviewId',
            'in',
            rows.map(({ reviewId }) => reviewId),
          )
          .where('reviewReport.dismissedAt', 'is', null)
          .orderBy('reviewReport.createdAt', 'desc')
          .execute()
      : [];
    const byReview = new Map<string, ReportRow[]>();

    for (const report of reports) {
      byReview.set(report.reviewId, [
        ...(byReview.get(report.reviewId) ?? []),
        {
          reporterName: report.displayUsername ?? report.username ?? report.name,
          reason: report.reason,
          detail: report.detail,
          reportedAt: new Date(report.createdAt),
        },
      ]);
    }

    return {
      total: Number(rows[0]?.total ?? 0),
      rows: rows.map(row => ({
        reviewId: row.reviewId,
        userId: row.userId,
        username: row.displayUsername ?? row.username ?? row.name,
        isBanned: row.banned ?? false,
        bookId: row.bookId,
        bookTitle: row.bookTitle,
        text: row.text,
        hasSpoilers: row.hasSpoilers,
        writtenAt: new Date(row.updatedAt),
        reports: byReview.get(row.reviewId) ?? [],
      })),
    };
  }

  async reviews({ offset, limit }: PageRequest): Promise<Page<ReviewRow>> {
    const { rows } = await sql<{
      userId: string;
      username: string | null;
      displayUsername: string | null;
      name: string;
      banned: boolean | null;
      bookId: string;
      bookTitle: string;
      text: string;
      hasSpoilers: boolean;
      updatedAt: Date;
      total: string | number;
    }>`
      select r.user_id, u.username, u.display_username, u.name, u.banned, r.book_id,
        b.title as book_title, r.text, r.has_spoilers, r.updated_at,
        count(*) over () as total
      from review r
      join "user" u on u.id = r.user_id
      join book b on b.id = r.book_id
      where ${notDemo}
      order by r.updated_at desc, r.user_id, r.book_id
      offset ${offset} limit ${limit}
    `.execute(this.uow.db);

    return {
      total: Number(rows[0]?.total ?? 0),
      rows: rows.map(row => ({
        userId: row.userId,
        username: row.displayUsername ?? row.username ?? row.name,
        isBanned: row.banned ?? false,
        bookId: row.bookId,
        bookTitle: row.bookTitle,
        text: row.text,
        hasSpoilers: row.hasSpoilers,
        writtenAt: new Date(row.updatedAt),
      })),
    };
  }
}
