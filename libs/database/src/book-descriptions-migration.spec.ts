import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { CamelCasePlugin, Kysely, PGliteDialect, sql } from 'kysely';

import type { Database } from './database.type';
import { runMigrations } from './migration-runner';
import { down, up } from './migrations/027_book_descriptions';

const DUNE = '11111111-1111-4111-8111-111111111111';
const ISBN = '9788466356961';
const FETCHED_AT = new Date('2026-12-01T00:00:00Z');

test('the synopses kept with the details of books and editions move to a table of their own', async () => {
  const db = new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: await PGlite.create() }),
    plugins: [new CamelCasePlugin()],
  });
  await runMigrations(db, { log() {} });
  const plain = db.withoutPlugins() as Kysely<unknown>;
  await down(plain);

  await db.insertInto('book').values({ id: DUNE, title: 'Dune', authors: [] }).execute();
  await sql`
    insert into book_information (book_id, description, first_published_year, fetched_at)
    values (${DUNE}, 'Paul Atreides', 1965, ${FETCHED_AT})
  `.execute(db);
  await sql`
    insert into edition_information (isbn, description, page_count, fetched_at)
    values (${ISBN}, 'Edición de bolsillo', 304, ${FETCHED_AT}), ('9788497596671', null, 200, ${FETCHED_AT})
  `.execute(db);

  await up(plain);

  assert.deepEqual(
    await db.selectFrom('bookDescription').selectAll().orderBy('text', 'desc').execute(),
    [
      {
        bookId: DUNE,
        isbn: null,
        source: 'open-library',
        language: null,
        text: 'Paul Atreides',
        url: null,
      },
      {
        bookId: null,
        isbn: ISBN,
        source: 'open-library',
        language: null,
        text: 'Edición de bolsillo',
        url: null,
      },
    ],
  );
  assert.deepEqual(await db.selectFrom('bookInformation').selectAll().execute(), [
    { bookId: DUNE, firstPublishedYear: 1965, fetchedAt: FETCHED_AT },
  ]);
  await assert.rejects(
    db
      .insertInto('bookDescription')
      .values({
        bookId: DUNE,
        isbn: ISBN,
        source: 'open-library',
        language: null,
        text: 'x',
        url: null,
      })
      .execute(),
  );

  await down(plain);

  assert.deepEqual(
    (await sql<{ description: string }>`select description from book_information`.execute(db)).rows,
    [{ description: 'Paul Atreides' }],
  );
  await db.destroy();
});
