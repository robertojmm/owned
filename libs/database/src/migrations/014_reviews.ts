import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('review')
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('book_id', 'uuid', column =>
      column.notNull().references('book.id').onDelete('cascade'),
    )
    .addColumn('text', 'text', column =>
      column.notNull().check(sql`length(text) between 1 and 1000`),
    )
    .addColumn('has_spoilers', 'boolean', column => column.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('review_pkey', ['user_id', 'book_id'])
    .execute();
  await db.schema
    .createIndex('review_book_id_idx')
    .on('review')
    .columns(['book_id', 'updated_at desc'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('review').execute();
}
