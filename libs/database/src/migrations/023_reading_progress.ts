import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('reading')
    .addColumn('page', 'integer')
    .addColumn('pages', 'integer')
    .execute();
  await db.schema
    .alterTable('reading')
    .addCheckConstraint(
      'reading_progress_check',
      sql`(page is null and pages is null) or (not is_finished and pages between 1 and 10000 and page between 0 and pages)`,
    )
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('reading').dropConstraint('reading_progress_check').execute();
  await db.schema.alterTable('reading').dropColumn('page').dropColumn('pages').execute();
}
