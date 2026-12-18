import { type Kysely, sql } from 'kysely';

const SERVER_DEVICE_ID = '5e7e7e7e-0000-4000-8000-000000000000';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('sync_state')
    .addColumn('user_id', 'text', column =>
      column.primaryKey().references('user.id').onDelete('cascade'),
    )
    .addColumn('seq', 'integer', column => column.notNull())
    .addColumn('hlc', 'text')
    .execute();

  await db.schema
    .createTable('sync_entry')
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('key', 'text', column => column.notNull())
    .addColumn('seq', 'integer', column => column.notNull())
    .addColumn('state', 'jsonb', column => column.notNull())
    .addPrimaryKeyConstraint('sync_entry_pkey', ['user_id', 'key'])
    .addUniqueConstraint('sync_entry_user_id_seq_key', ['user_id', 'seq'])
    .execute();

  await db.schema
    .createTable('processed_operation')
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('operation_id', 'uuid', column => column.notNull())
    .addColumn('status', 'text', column => column.notNull())
    .addColumn('reason', 'text')
    .addColumn('processed_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('processed_operation_pkey', ['user_id', 'operation_id'])
    .execute();

  await sql`
    with entry as (
      select 'owned' as list, user_id, book_id, isbn, label_title, label_cover_url, created_at
      from owned_book
      union all
      select 'wanted', user_id, book_id, isbn, label_title, label_cover_url, created_at
      from wanted_book
    ), stamped as (
      select *,
        list || case when isbn is null then ':book:' || book_id else ':isbn:' || isbn end as key,
        lpad(floor(extract(epoch from created_at) * 1000)::bigint::text, 15, '0')
          || '-00000-' || ${sql.lit(SERVER_DEVICE_ID)} as hlc
      from entry
    ), latest as (
      select distinct on (user_id, key) *
      from stamped
      order by user_id, key, book_id nulls last, created_at
    )
    insert into sync_entry (user_id, key, seq, state)
    select user_id, key, row_number() over (partition by user_id order by created_at, key),
      jsonb_strip_nulls(jsonb_build_object(
        'key', key,
        'list', list,
        'isbn', isbn,
        'isKept', jsonb_build_object('value', true, 'hlc', hlc),
        'bookId', case when book_id is not null
          then jsonb_build_object('value', book_id, 'hlc', hlc) end,
        'label', case when label_title is not null
          then jsonb_build_object(
            'value', jsonb_build_object('title', label_title, 'coverUrl', label_cover_url),
            'hlc', hlc
          ) end
      ))
    from latest
  `.execute(db);

  await sql`
    insert into sync_state (user_id, seq, hlc)
    select user_id, max(seq), max((state -> 'isKept' ->> 'hlc') collate "C")
    from sync_entry
    group by user_id
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ['processed_operation', 'sync_entry', 'sync_state']) {
    await db.schema.dropTable(table).execute();
  }
}
