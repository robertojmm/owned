import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('reading')
    .addColumn('id', 'uuid', column => column.notNull())
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('book_id', 'uuid', column =>
      column.notNull().references('book.id').onDelete('cascade'),
    )
    .addColumn('is_finished', 'boolean', column => column.notNull())
    .addColumn('started_on', 'date')
    .addColumn('finished_on', 'date')
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('reading_pkey', ['user_id', 'book_id', 'id'])
    .addCheckConstraint(
      'reading_dates_check',
      sql`(is_finished or finished_on is null) and started_on <= finished_on`,
    )
    .execute();
  await db.schema.createIndex('reading_book_id_idx').on('reading').column('book_id').execute();
  await db.schema
    .createIndex('reading_in_progress_key')
    .unique()
    .on('reading')
    .columns(['user_id', 'book_id'])
    .where(sql.ref('is_finished'), '=', false)
    .execute();

  await db.schema
    .createTable('rating')
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('book_id', 'uuid', column =>
      column.notNull().references('book.id').onDelete('cascade'),
    )
    .addColumn('stars', 'smallint', column => column.notNull().check(sql`stars between 1 and 5`))
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('rating_pkey', ['user_id', 'book_id'])
    .execute();
  await db.schema.createIndex('rating_book_id_idx').on('rating').column('book_id').execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ['rating', 'reading']) {
    await db.schema.dropTable(table).execute();
  }
}
