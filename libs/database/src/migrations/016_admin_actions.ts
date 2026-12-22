import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('admin_action')
    .addColumn('id', 'uuid', column => column.primaryKey())
    .addColumn('admin_id', 'text', column => column.references('user.id').onDelete('set null'))
    .addColumn('admin_name', 'text', column => column.notNull())
    .addColumn('action', 'text', column => column.notNull())
    .addColumn('target_name', 'text', column => column.notNull())
    .addColumn('detail', 'text')
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .execute();

  await db.schema
    .createIndex('admin_action_created_at_idx')
    .on('admin_action')
    .column('created_at')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('admin_action').execute();
}
