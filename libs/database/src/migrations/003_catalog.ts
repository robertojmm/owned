import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('book')
    .addColumn('id', 'uuid', column => column.primaryKey())
    .addColumn('title', 'text', column => column.notNull())
    .addColumn('authors', sql`text[]`, column => column.notNull())
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .execute();

  await db.schema
    .createTable('book_source')
    .addColumn('provider', 'text', column => column.notNull())
    .addColumn('provider_book_id', 'text', column => column.notNull())
    .addColumn('book_id', 'uuid', column => column.notNull())
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('book_source_pkey', ['provider', 'provider_book_id'])
    .addForeignKeyConstraint('book_source_book_id_fkey', ['book_id'], 'book', ['id'], key =>
      key.deferrable().initiallyDeferred(),
    )
    .execute();

  await db.schema
    .createIndex('book_source_book_id_idx')
    .on('book_source')
    .column('book_id')
    .execute();

  await db.schema
    .createTable('edition')
    .addColumn('isbn', 'text', column => column.primaryKey())
    .addColumn('book_id', 'uuid', column => column.notNull().references('book.id'))
    .addColumn('title', 'text', column => column.notNull())
    .addColumn('subtitle', 'text')
    .addColumn('publisher', 'text')
    .addColumn('published_year', 'int4')
    .addColumn('language', 'text')
    .addColumn('cover_url', 'text')
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .execute();

  await db.schema.createIndex('edition_book_id_idx').on('edition').column('book_id').execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('edition').execute();
  await db.schema.dropTable('book_source').execute();
  await db.schema.dropTable('book').execute();
}
