import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('catalog_suggestion')
    .addColumn('id', 'uuid', column => column.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('book_id', 'uuid', column =>
      column.notNull().references('book.id').onDelete('cascade'),
    )
    .addColumn('isbn', 'text')
    .addColumn('changes', 'jsonb', column => column.notNull())
    .addColumn('before', 'jsonb', column => column.notNull())
    .addColumn('comment', 'text')
    .addColumn('outcome', 'text')
    .addColumn('reason', 'text')
    .addColumn('reviewer_id', 'text', column => column.references('user.id').onDelete('set null'))
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addColumn('resolved_at', 'timestamptz')
    .addCheckConstraint(
      'catalog_suggestion_outcome_check',
      sql`outcome is null or outcome in ('accepted', 'edited', 'rejected')`,
    )
    .execute();
  await sql`
    create unique index catalog_suggestion_pending_idx
    on catalog_suggestion (user_id, book_id, coalesce(isbn, ''))
    where outcome is null
  `.execute(db);
  await sql`
    create index catalog_suggestion_waiting_idx on catalog_suggestion (created_at)
    where outcome is null
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('catalog_suggestion').execute();
}
