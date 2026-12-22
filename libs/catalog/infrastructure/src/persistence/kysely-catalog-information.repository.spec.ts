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
    await information.saveBook(
      DUNE,
      { description: 'Paul Atreides', firstPublishedYear: 1969 },
      FETCHED_AT,
    );
    assert.deepEqual(await information.findBook(DUNE), {
      information: { description: 'Paul Atreides', firstPublishedYear: 1969 },
      fetchedAt: FETCHED_AT,
    });

    const later = new Date('2027-01-30T10:00:00Z');
    await information.saveBook(DUNE, { description: undefined, firstPublishedYear: 1969 }, later);
    assert.deepEqual(await information.findBook(DUNE), {
      information: { description: undefined, firstPublishedYear: 1969 },
      fetchedAt: later,
    });
  });

  test('keeps what is known about an edition', async () => {
    const edition = {
      description: undefined,
      pageCount: 304,
      format: 'pocket' as const,
      series: 'Las crónicas de Dune, 2',
    };

    await information.saveEdition(PAPERBACK, edition, FETCHED_AT);
    await information.saveEdition(PAPERBACK, edition, FETCHED_AT);

    assert.deepEqual(await information.findEdition(PAPERBACK), {
      information: edition,
      fetchedAt: FETCHED_AT,
    });
  });

  test('forgets what it knew about a book that is removed', async () => {
    await db.deleteFrom('bookSource').execute();
    await db.deleteFrom('book').where('id', '=', DUNE.toPrimitives()).execute();

    assert.equal(await information.findBook(DUNE), undefined);
  });
});
