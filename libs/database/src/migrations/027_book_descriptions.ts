import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('book_description')
    .addColumn('book_id', 'uuid', column =>
      column.references('book_information.book_id').onDelete('cascade').onUpdate('cascade'),
    )
    .addColumn('isbn', 'text', column =>
      column.references('edition_information.isbn').onDelete('cascade').onUpdate('cascade'),
    )
    .addColumn('source', 'text', column => column.notNull())
    .addColumn('language', 'text')
    .addColumn('text', 'text', column => column.notNull())
    .addColumn('url', 'text')
    .addCheckConstraint('book_description_owner_check', sql`num_nonnulls(book_id, isbn) = 1`)
    .execute();
  await db.schema
    .createIndex('book_description_book_id_idx')
    .on('book_description')
    .column('book_id')
    .execute();
  await db.schema
    .createIndex('book_description_isbn_idx')
    .on('book_description')
    .column('isbn')
    .execute();

  await sql`
    insert into book_description (book_id, source, text)
    select book_id, 'open-library', description from book_information where description is not null
  `.execute(db);
  await sql`
    insert into book_description (isbn, source, text)
    select isbn, 'open-library', description from edition_information where description is not null
  `.execute(db);

  for (const table of ['book_information', 'edition_information']) {
    await db.schema.alterTable(table).dropColumn('description').execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ['book_information', 'edition_information']) {
    await db.schema.alterTable(table).addColumn('description', 'text').execute();
  }

  await sql`
    update book_information set description = book_description.text
    from book_description
    where book_description.book_id = book_information.book_id
      and book_description.source = 'open-library'
  `.execute(db);
  await sql`
    update edition_information set description = book_description.text
    from book_description
    where book_description.isbn = edition_information.isbn
      and book_description.source = 'open-library'
  `.execute(db);
  await db.schema.dropTable('book_description').execute();
}
