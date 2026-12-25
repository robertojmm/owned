import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Kysely } from 'kysely';

import type { Database } from '@owned/database';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { BookId, Isbn } from '@owned/shared-kernel';

import { createDatabase } from '../test-support/database';
import { KyselyCatalogInformationRepository } from './kysely-catalog-information.repository';

const DUNE = BookId.generate();
const PAPERBACK = Isbn.fromString('9788466356961');
const FETCHED_AT = new Date('2026-12-22T10:00:00Z');

describe('KyselyCatalogInformationRepository', () => {
  let db: Kysely<Database>;
  let information: KyselyCatalogInformationRepository;

  before(async () => {
    db = await createDatabase();
    information = new KyselyCatalogInformationRepository(new KyselyUnitOfWork(db));

    await db
      .insertInto('book')
      .values({ id: DUNE.toPrimitives(), title: 'Dune Messiah', authors: ['Frank Herbert'] })
      .execute();
  });

  after(() => db?.destroy());

  test('knows nothing until it is told', async () => {
    assert.equal(await information.findBook(DUNE), undefined);
    assert.equal(await information.findEdition(PAPERBACK), undefined);
  });

  test('keeps what is known about a book, and replaces it when told again', async () => {
    const descriptions = [
      {
        source: 'open-library' as const,
        language: undefined,
        text: 'Paul Atreides',
        url: undefined,
      },
      {
        source: 'wikipedia' as const,
        language: 'en',
        text: 'Dune Messiah is a 1969 science fiction novel.',
        url: 'https://en.wikipedia.org/wiki/Dune_Messiah',
      },
      {
        source: 'wikipedia' as const,
        language: 'es',
        text: 'El mesías de Dune es una novela de 1969.',
        url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
      },
    ];

    await information.saveBook(DUNE, { firstPublishedYear: 1969, descriptions }, FETCHED_AT);
    assert.deepEqual(await information.findBook(DUNE), {
      information: { firstPublishedYear: 1969, descriptions },
      fetchedAt: FETCHED_AT,
    });

    const later = new Date('2027-01-30T10:00:00Z');
    await information.saveBook(
      DUNE,
      { firstPublishedYear: 1969, descriptions: descriptions.slice(2) },
      later,
    );
    assert.deepEqual(await information.findBook(DUNE), {
      information: { firstPublishedYear: 1969, descriptions: descriptions.slice(2) },
      fetchedAt: later,
    });
  });

  test('keeps what is known about an edition apart from its book', async () => {
    const edition = {
      pageCount: 304,
      format: 'pocket' as const,
      series: 'Las crónicas de Dune, 2',
      descriptions: [
        {
          source: 'open-library' as const,
          language: 'es',
          text: 'Edición de bolsillo',
          url: undefined,
        },
      ],
    };

    await information.saveEdition(PAPERBACK, edition, FETCHED_AT);
    await information.saveEdition(PAPERBACK, edition, FETCHED_AT);

    assert.deepEqual(await information.findEdition(PAPERBACK), {
      information: edition,
      fetchedAt: FETCHED_AT,
    });
    assert.equal((await information.findBook(DUNE))?.information.descriptions.length, 1);
  });

  test('leaves editions to be asked about again, keeping what it knew', async () => {
    await information.expireEditions([PAPERBACK]);

    const edition = await information.findEdition(PAPERBACK);
    assert.deepEqual(edition?.fetchedAt, new Date(0));
    assert.equal(edition?.information.pageCount, 304);
  });

  test('forgets what it knew about a book that is removed', async () => {
    await db.deleteFrom('bookSource').execute();
    await db.deleteFrom('book').where('id', '=', DUNE.toPrimitives()).execute();

    assert.equal(await information.findBook(DUNE), undefined);
    assert.deepEqual(
      await db.selectFrom('bookDescription').select('isbn').where('isbn', 'is', null).execute(),
      [],
    );
  });
});
