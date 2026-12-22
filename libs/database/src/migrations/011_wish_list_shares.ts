import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('wish_list_share')
    .addColumn('user_id', 'text', column =>
      column.primaryKey().references('user.id').onDelete('cascade'),
    )
    .addColumn('token', 'text', column => column.notNull().unique())
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('wish_list_share').execute();
}
