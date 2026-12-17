import { type Kysely, sql } from 'kysely';

const CATALOG_TABLES = ['book', 'edition'] as const;
const COLLECTION_TABLES = ['owned_book', 'wanted_book'] as const;

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const table of CATALOG_TABLES) {
    await db.schema
      .alterTable(table)
      .addColumn('owner_id', 'text', column => column.references('user.id').onDelete('cascade'))
      .execute();
  }

  await db.schema.createIndex('book_owner_id_idx').on('book').column('owner_id').execute();

  await db.schema.alterTable('edition').dropConstraint('edition_pkey').execute();
  await db.schema
    .alterTable('edition')
    .alterColumn('isbn', column => column.setNotNull())
    .execute();
  await sql`create unique index edition_common_isbn_key on edition (isbn) where owner_id is null`.execute(
    db,
  );
  await sql`create unique index edition_owner_id_isbn_key on edition (owner_id, isbn) where owner_id is not null`.execute(
    db,
  );

  for (const table of COLLECTION_TABLES) {
    await db.schema
      .alterTable(table)
      .alterColumn('book_id', column => column.dropNotNull())
      .execute();
    await db.schema
      .alterTable(table)
      .addCheckConstraint(`${table}_reference_check`, sql`book_id is not null or isbn is not null`)
      .execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of COLLECTION_TABLES) {
    await sql`delete from ${sql.table(table)} where book_id is null or book_id in (select id from book where owner_id is not null)`.execute(
      db,
    );
    await db.schema.alterTable(table).dropConstraint(`${table}_reference_check`).execute();
    await db.schema
      .alterTable(table)
      .alterColumn('book_id', column => column.setNotNull())
      .execute();
  }

  await sql`delete from edition where owner_id is not null`.execute(db);
  await sql`delete from book where owner_id is not null`.execute(db);
  await db.schema.dropIndex('edition_owner_id_isbn_key').execute();
  await db.schema.dropIndex('edition_common_isbn_key').execute();
  await db.schema.alterTable('edition').addPrimaryKeyConstraint('edition_pkey', ['isbn']).execute();

  for (const table of CATALOG_TABLES) {
    await db.schema.alterTable(table).dropColumn('owner_id').execute();
  }
}
