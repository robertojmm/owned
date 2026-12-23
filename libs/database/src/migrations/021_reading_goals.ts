import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('reading_goal')
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('year', 'integer', column => column.notNull())
    .addColumn('target', 'integer', column => column.notNull().check(sql`target between 1 and 365`))
    .addColumn('updated_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint('reading_goal_pkey', ['user_id', 'year'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('reading_goal').execute();
}
