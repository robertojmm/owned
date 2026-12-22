import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('reader_profile')
    .addColumn('user_id', 'text', column =>
      column.primaryKey().references('user.id').onDelete('cascade'),
    )
    .addColumn('avatar_style', 'text', column => column.notNull())
    .addColumn('avatar_seed', 'text', column => column.notNull())
    .addColumn('is_public', 'boolean', column => column.notNull().defaultTo(false))
    .addColumn('updated_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('reader_profile').execute();
}
