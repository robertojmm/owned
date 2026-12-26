import type { Kysely } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('edition')
    .addColumn('is_cover_borrowed', 'boolean', column => column.notNull().defaultTo(false))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('edition').dropColumn('is_cover_borrowed').execute();
}
