import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('notification')
    .addColumn('id', 'uuid', column => column.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('kind', 'text', column => column.notNull())
    .addColumn('group_key', 'text', column => column.notNull())
    .addColumn('actor_id', 'text', column => column.references('user.id').onDelete('cascade'))
    .addColumn('review_id', 'uuid', column => column.references('review.id').onDelete('cascade'))
    .addColumn('book_id', 'uuid', column => column.references('book.id').onDelete('cascade'))
    .addColumn('year', 'integer')
    .addColumn('count', 'integer', column => column.notNull().defaultTo(1))
    .addColumn('read_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint('notification_group_key', ['user_id', 'kind', 'group_key'])
    .execute();
  await db.schema
    .createIndex('notification_user_updated_at_idx')
    .on('notification')
    .columns(['user_id', 'updated_at'])
    .execute();
  await db.schema
    .createTable('push_subscription')
    .addColumn('endpoint', 'text', column => column.primaryKey())
    .addColumn('user_id', 'text', column =>
      column.notNull().references('user.id').onDelete('cascade'),
    )
    .addColumn('p256dh', 'text', column => column.notNull())
    .addColumn('auth', 'text', column => column.notNull())
    .addColumn('locale', 'text', column => column.notNull())
    .addColumn('created_at', 'timestamptz', column => column.notNull().defaultTo(sql`now()`))
    .execute();
  await db.schema
    .createIndex('push_subscription_user_id_idx')
    .on('push_subscription')
    .column('user_id')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('push_subscription').execute();
  await db.schema.dropTable('notification').execute();
}
