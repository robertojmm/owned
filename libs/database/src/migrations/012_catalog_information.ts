import type { Kysely } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('book_information')
    .addColumn('book_id', 'uuid', column =>
      column.primaryKey().references('book.id').onDelete('cascade'),
    )
    .addColumn('description', 'text')
    .addColumn('first_published_year', 'int4')
    .addColumn('fetched_at', 'timestamptz', column => column.notNull())
    .execute();

  await db.schema
    .createTable('edition_information')
    .addColumn('isbn', 'text', column => column.primaryKey())
    .addColumn('description', 'text')
    .addColumn('page_count', 'int4')
    .addColumn('format', 'text')
    .addColumn('series', 'text')
    .addColumn('fetched_at', 'timestamptz', column => column.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ['edition_information', 'book_information']) {
    await db.schema.dropTable(table).execute();
  }
}
