import type { Kysely } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('edition')
    .addColumn('cover_chosen_at', 'timestamptz')
    .addColumn('automatic_cover_url', 'text')
    .addColumn('is_automatic_cover_borrowed', 'boolean', column =>
      column.notNull().defaultTo(false),
    )
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('edition')
    .dropColumn('cover_chosen_at')
    .dropColumn('automatic_cover_url')
    .dropColumn('is_automatic_cover_borrowed')
    .execute();
}
