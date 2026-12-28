import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('owned_book')
    .addColumn('formats', sql`text[]`, column =>
      column.notNull().defaultTo(sql`array['paper']::text[]`),
    )
    .execute();

  await db.schema
    .alterTable('owned_book')
    .addCheckConstraint(
      'owned_book_formats_check',
      sql`cardinality(formats) > 0 and formats <@ array['paper', 'ebook']::text[]`,
    )
    .execute();

  await sql`
    update owned_book
    set formats = array['ebook']
    from edition_information
    where edition_information.isbn = owned_book.isbn and edition_information.format = 'ebook'
  `.execute(db);

  await sql`
    with ebook as (
      select sync_entry.user_id, sync_entry.key,
        row_number() over (partition by sync_entry.user_id order by sync_entry.seq) as position
      from sync_entry
      join owned_book on owned_book.user_id = sync_entry.user_id
        and sync_entry.key = 'owned:isbn:' || owned_book.isbn
      where owned_book.formats = array['ebook']
    ), moved as (
      update sync_entry
      set seq = sync_state.seq + ebook.position,
        state = sync_entry.state || jsonb_build_object(
          'formats',
          jsonb_build_object('value', '["ebook"]'::jsonb, 'hlc', sync_entry.state -> 'isKept' -> 'hlc')
        )
      from ebook, sync_state
      where sync_entry.user_id = ebook.user_id and sync_entry.key = ebook.key
        and sync_state.user_id = ebook.user_id
      returning sync_entry.user_id, sync_entry.seq
    )
    update sync_state
    set seq = latest.seq
    from (select user_id, max(seq) as seq from moved group by user_id) as latest
    where sync_state.user_id = latest.user_id
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`update sync_entry set state = state - 'formats' where state ? 'formats'`.execute(db);
  await db.schema.alterTable('owned_book').dropColumn('formats').execute();
}
