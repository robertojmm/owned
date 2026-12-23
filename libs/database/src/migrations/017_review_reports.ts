import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('review')
    .addColumn('id', 'uuid', column => column.notNull().defaultTo(sql`gen_random_uuid()`))
    .execute();
  await db.schema.alterTable('review').addUniqueConstraint('review_id_key', ['id']).execute();

  await db.schema
    .createTable('review_report')
    .addColumn('id', 'uuid', column => column.primaryKey())
    .addColumn('review_id', 'uuid', column =>
      column.notNull().references('review.id').onDelete('cascade'),
    )
    .addColumn('reporter_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('reason', 'text', column => column.notNull())
    .addColumn('detail', 'text')
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addColumn('dismissed_at', 'timestamptz')
    .addUniqueConstraint('review_report_review_reporter_key', ['review_id', 'reporter_id'])
    .execute();

  await db.schema
    .createIndex('review_report_pending_idx')
    .on('review_report')
    .column('created_at')
    .where(sql.ref('dismissed_at'), 'is', null)
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('review_report').execute();
  await db.schema.alterTable('review').dropColumn('id').execute();
}
