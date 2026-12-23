import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('follow')
    .addColumn('follower_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('followed_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('follow_pkey', ['follower_id', 'followed_id'])
    .addCheckConstraint('follow_not_oneself', sql`follower_id <> followed_id`)
    .execute();
  await db.schema
    .createIndex('follow_followed_id_idx')
    .on('follow')
    .column('followed_id')
    .execute();

  for (const table of ['reading', 'rating']) {
    await db.schema
      .alterTable(table)
      .addColumn('updated_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
      .execute();
    await sql`update ${sql.table(table)} set updated_at = created_at`.execute(db);
    await db.schema.createIndex(`${table}_updated_at_idx`).on(table).column('updated_at').execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ['reading', 'rating']) {
    await db.schema.alterTable(table).dropColumn('updated_at').execute();
  }
  await db.schema.dropTable('follow').execute();
}
