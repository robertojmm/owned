import { type Kysely, sql } from 'kysely';

const TABLES = ['owned_book', 'wanted_book'] as const;

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('edition')
    .addUniqueConstraint('edition_isbn_book_id_key', ['isbn', 'book_id'])
    .execute();

  for (const table of TABLES) {
    await db.schema
      .createTable(table)
      .addColumn('id', 'uuid', column => column.primaryKey())
      .addColumn('user_id', 'text', column =>
        column.notNull().references('user.id').onDelete('cascade'),
      )
      .addColumn('book_id', 'uuid', column => column.notNull().references('book.id'))
      .addColumn('isbn', 'text')
      .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
      .addForeignKeyConstraint(`${table}_edition_fkey`, ['isbn', 'book_id'], 'edition', [
        'isbn',
        'book_id',
      ])
      .execute();

    await db.schema
      .createIndex(`${table}_user_id_book_id_idx`)
      .on(table)
      .columns(['user_id', 'book_id'])
      .execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of TABLES) {
    await db.schema.dropTable(table).execute();
  }

  await db.schema.alterTable('edition').dropConstraint('edition_isbn_book_id_key').execute();
}
