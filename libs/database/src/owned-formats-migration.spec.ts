import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { CamelCasePlugin, Kysely, PGliteDialect } from 'kysely';

import type { Database } from './database.type';
import { runMigrations } from './migration-runner';
import { down, up } from './migrations/031_owned_formats';

const DUNE = '11111111-1111-4111-8111-111111111111';
const EBOOK = '9788466356961';
const PAPERBACK = '9788497596671';
const HLC = '001767225600000-00000-5e7e7e7e-0000-4000-8000-000000000000';

test('the entries of ebook editions are kept in ebook, and the devices are told', async () => {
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

  for (const isbn of [EBOOK, PAPERBACK]) {
    await db
      .insertInto('edition')
      .values({
        isbn,
        bookId: DUNE,
        title: 'Dune',
        subtitle: null,
        publisher: null,
        publishedYear: null,
        language: null,
        coverUrl: null,
      })
      .execute();
  }

  await db
    .insertInto('editionInformation')
    .values([
      { isbn: EBOOK, pageCount: null, format: 'ebook', series: null, fetchedAt: createdAt },
      { isbn: PAPERBACK, pageCount: null, format: 'paperback', series: null, fetchedAt: createdAt },
    ])
    .execute();
  await db
    .insertInto('ownedBook')
    .values(
      [EBOOK, PAPERBACK].map((isbn, index) => ({
        id: `2222222${index}-2222-4222-8222-222222222222`,
        userId: 'reader',
        bookId: DUNE,
        isbn,
        createdAt,
      })),
    )
    .execute();
  await db
    .insertInto('syncEntry')
    .values(
      [EBOOK, PAPERBACK].map((isbn, index) => ({
        userId: 'reader',
        key: `owned:isbn:${isbn}`,
        seq: index + 1,
        state: JSON.stringify({
          key: `owned:isbn:${isbn}`,
          list: 'owned',
          isbn,
          isKept: { value: true, hlc: HLC },
        }),
      })),
    )
    .execute();
  await db.insertInto('syncState').values({ userId: 'reader', seq: 2, hlc: HLC }).execute();

  await up(plain);

  const owned = await db
    .selectFrom('ownedBook')
    .select(['isbn', 'formats'])
    .orderBy('isbn')
    .execute();
  assert.deepEqual(owned, [
    { isbn: EBOOK, formats: ['ebook'] },
    { isbn: PAPERBACK, formats: ['paper'] },
  ]);

  const entries = await db
    .selectFrom('syncEntry')
    .select(['key', 'seq', 'state'])
    .orderBy('seq')
    .execute();
  assert.deepEqual(
    entries.map(({ key, seq }) => ({ key, seq })),
    [
      { key: `owned:isbn:${PAPERBACK}`, seq: 2 },
      { key: `owned:isbn:${EBOOK}`, seq: 3 },
    ],
  );
  assert.deepEqual((entries[1].state as { formats: unknown }).formats, {
    value: ['ebook'],
    hlc: HLC,
  });
  assert.equal((await db.selectFrom('syncState').select('seq').executeTakeFirstOrThrow()).seq, 3);

  await assert.rejects(
    db.updateTable('ownedBook').set({ formats: [] }).where('isbn', '=', EBOOK).execute(),
  );
  await assert.rejects(
    db
      .updateTable('ownedBook')
      .set({ formats: ['audiobook'] })
      .where('isbn', '=', EBOOK)
      .execute(),
  );
});
