import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { CamelCasePlugin, Kysely, PGliteDialect } from 'kysely';

import type { Database } from './database.type';
import { runMigrations } from './migration-runner';
import { down, up } from './migrations/008_sync';

const DUNE = '11111111-1111-4111-8111-111111111111';
const ISBN = '9788466356961';
const HLC = '001767225600000-00000-5e7e7e7e-0000-4000-8000-000000000000';

test('the entries kept before synchronising existed are written down', async () => {
  const db = new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: await PGlite.create() }),
    plugins: [new CamelCasePlugin()],
  });
  await runMigrations(db, { log() {} });
  const plain = db.withoutPlugins() as Kysely<unknown>;
  await down(plain);

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  await db
    .insertInto('user')
    .values({
      id: 'reader',
      name: 'reader',
      email: 'reader@no-email.invalid',
      emailVerified: false,
      role: 'reader',
      createdAt,
      updatedAt: createdAt,
    })
    .execute();
  await db.insertInto('book').values({ id: DUNE, title: 'Dune', authors: [] }).execute();
  await db
    .insertInto('ownedBook')
    .values({
      id: '22222222-2222-4222-8222-222222222222',
      userId: 'reader',
      bookId: DUNE,
      isbn: null,
      labelTitle: 'Dune',
      createdAt,
    })
    .execute();
  await db
    .insertInto('wantedBook')
    .values({
      id: '33333333-3333-4333-8333-333333333333',
      userId: 'reader',
      bookId: null,
      isbn: ISBN,
      createdAt: new Date('2025-01-01T00:00:00.000Z'),
    })
    .execute();

  await up(plain);

  const entries = await db
    .selectFrom('syncEntry')
    .select(['seq', 'state'])
    .orderBy('seq')
    .execute();
  assert.deepEqual(entries, [
    {
      seq: 1,
      state: {
        key: `wanted:isbn:${ISBN}`,
        list: 'wanted',
        isbn: ISBN,
        isKept: { value: true, hlc: HLC.replace('001767225600000', '001735689600000') },
      },
    },
    {
      seq: 2,
      state: {
        key: `owned:book:${DUNE}`,
        list: 'owned',
        isKept: { value: true, hlc: HLC },
        bookId: { value: DUNE, hlc: HLC },
        label: { value: { title: 'Dune' }, hlc: HLC },
      },
    },
  ]);
  assert.deepEqual(await db.selectFrom('syncState').selectAll().execute(), [
    { userId: 'reader', seq: 2, hlc: HLC },
  ]);

  await db.destroy();
});
