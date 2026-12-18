import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { CamelCasePlugin, Kysely, PGliteDialect } from 'kysely';

import type { Database } from './database.type';
import { runMigrations } from './migration-runner';
import { down, up } from './migrations/009_unique_entries';

const DUNE = '11111111-1111-4111-8111-111111111111';
const ISBN = '9788466356961';
const ANOTHER_ISBN = '9788497596671';
const toId = (number: number) => `${number}0000000-0000-4000-8000-000000000000`;

test('repeated entries are joined, keeping the identified one, and cannot come back', async () => {
  const db = new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: await PGlite.create() }),
    plugins: [new CamelCasePlugin()],
  });
  await runMigrations(db, { log() {} });
  const plain = db.withoutPlugins() as Kysely<unknown>;
  await down(plain);

  for (const id of ['reader', 'stranger']) {
    await db
      .insertInto('user')
      .values({
        id,
        name: id,
        email: `${id}@no-email.invalid`,
        emailVerified: false,
        role: 'reader',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
  }
  await db.insertInto('book').values({ id: DUNE, title: 'Dune', authors: [] }).execute();
  await db
    .insertInto('edition')
    .values({
      isbn: ISBN,
      bookId: DUNE,
      title: 'Dune',
      subtitle: null,
      publisher: null,
      publishedYear: null,
      language: null,
      coverUrl: null,
    })
    .execute();

  const entries = [
    { userId: 'reader', bookId: null, isbn: ISBN },
    { userId: 'reader', bookId: DUNE, isbn: ISBN },
    { userId: 'reader', bookId: DUNE, isbn: null },
    { userId: 'reader', bookId: DUNE, isbn: null },
    { userId: 'reader', bookId: null, isbn: ANOTHER_ISBN },
    { userId: 'stranger', bookId: null, isbn: ISBN },
  ].map((entry, index) => ({
    ...entry,
    id: toId(index + 1),
    createdAt: new Date(Date.UTC(2026, 0, index + 1)),
  }));

  for (const table of ['ownedBook', 'wantedBook'] as const) {
    await db.insertInto(table).values(entries).execute();
  }

  await up(plain);

  for (const table of ['ownedBook', 'wantedBook'] as const) {
    const rows = await db.selectFrom(table).select('id').orderBy('id').execute();
    assert.deepEqual(
      rows.map(({ id }) => id),
      [2, 3, 5, 6].map(toId),
    );

    for (const [index, { createdAt, ...entry }] of [entries[0], entries[3]].entries()) {
      await assert.rejects(
        db
          .insertInto(table)
          .values({ ...entry, id: toId(8 + index) })
          .execute(),
        /unique constraint/,
      );
    }
  }

  await db.destroy();
});
