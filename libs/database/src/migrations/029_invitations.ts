import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('invitation')
    .addColumn('code_hash', 'text', column => column.primaryKey())
    .addColumn('invited_by', 'text', column => column.references('user.id').onDelete('set null'))
    .addColumn('user_id', 'text', column => column.references('user.id').onDelete('set null'))
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addColumn('expires_at', 'timestamptz', column => column.notNull())
    .addColumn('used_at', 'timestamptz')
    .execute();
  await db.schema
    .createIndex('invitation_invited_by_idx')
    .on('invitation')
    .column('invited_by')
    .execute();
  await db.schema
    .createIndex('invitation_user_id_idx')
    .on('invitation')
    .column('user_id')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('invitation').execute();
}
