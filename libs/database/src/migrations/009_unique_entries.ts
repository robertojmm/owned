import { type Kysely, sql } from 'kysely';

const TABLES = ['owned_book', 'wanted_book'] as const;

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const table of TABLES) {
    await sql`
      delete from ${sql.table(table)} where id in (
        select id from (
          select id, row_number() over (
            partition by user_id, coalesce(isbn, book_id::text)
            order by book_id nulls last, created_at, id
          ) as position
          from ${sql.table(table)}
        ) as entry
        where position > 1
      )
    `.execute(db);

    await db.schema
      .createIndex(`${table}_user_id_isbn_key`)
      .unique()
      .on(table)
      .columns(['user_id', 'isbn'])
      .where(sql.ref('isbn'), 'is not', null)
      .execute();
    await db.schema
      .createIndex(`${table}_user_id_book_id_key`)
      .unique()
      .on(table)
      .columns(['user_id', 'book_id'])
      .where(sql.ref('isbn'), 'is', null)
      .execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of TABLES) {
    await db.schema.dropIndex(`${table}_user_id_isbn_key`).execute();
    await db.schema.dropIndex(`${table}_user_id_book_id_key`).execute();
  }
}
