import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('catalog_suggestion')
    .addColumn('kind', 'text', column => column.notNull().defaultTo('change'))
    .execute();
  await db.schema
    .alterTable('catalog_suggestion')
    .addCheckConstraint('catalog_suggestion_kind_check', sql`kind in ('change', 'share')`)
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`delete from catalog_suggestion where kind = 'share'`.execute(db);
  await db.schema.alterTable('catalog_suggestion').dropColumn('kind').execute();
}
