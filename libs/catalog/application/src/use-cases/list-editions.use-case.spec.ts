import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import type { EditionDetails } from '@owned/catalog-domain';
import { Clock, NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import { EditionsFetcher } from '../services/editions-fetcher';
import {
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { ListEditionsUseCase } from './list-editions.use-case';

const userId = UserId.generate().toPrimitives();
const ONE_DAY = 24 * 60 * 60 * 1000;

class FakeClock extends Clock {
  time = Date.UTC(2026, 11, 17);

  now(): Date {
    return new Date(this.time);
  }
}

const edition = (isbn: string, details: Partial<EditionDetails> = {}) => ({
  isbn: Isbn.fromString(isbn),
  details: { title: 'Dune', ...details },
});

describe('ListEditionsUseCase', () => {
  let clock: FakeClock;
  let provider: FakeMetadataProvider;
  let useCase: ListEditionsUseCase;
  let bookId: string;

  const list = async (language = 'es') =>
    (await useCase.execute({ bookId, userId, language })).map(({ isbn }) => isbn);

  beforeEach(async () => {
    const uow = new FakeUnitOfWork();
    const catalog = new InMemoryCatalogRepository();
    clock = new FakeClock();
    provider = new FakeMetadataProvider(uow);
    useCase = new ListEditionsUseCase(catalog, new EditionsFetcher(catalog, provider, uow, clock));

    const book = await catalog.findOrAddBook({
      source: { provider: 'open-library', bookId: 'OL893461W' },
      title: 'Dune',
      authors: ['Frank Herbert'],
    });
    bookId = book.id.toPrimitives();
  });

  test('puts first the editions in the language of the reader, the newest before', async () => {
    provider.editions = [
      edition('9780441013593', { publishedYear: 2005 }),
      edition('9788497596671', { language: 'es', publishedYear: 2003 }),
      edition('9788412614404', { language: 'ca', publishedYear: 2023 }),
      edition('9788466356961', { publishedYear: 2021 }),
      edition('9786073197267', { language: 'es-MX' }),
    ];

    const options = await useCase.execute({ bookId, userId, language: 'es' });

    assert.deepEqual(
      options.map(({ isbn, isInLanguage }) => [isbn, isInLanguage]),
      [
        ['9788466356961', true],
        ['9788497596671', true],
        ['9786073197267', true],
        ['9788412614404', false],
        ['9780441013593', false],
      ],
    );
    assert.equal((await list('en'))[0], '9780441013593');
  });

  test('asks the provider again only after a month', async () => {
    provider.editions = [edition('9788497596671')];
    await list();
    await list();
    assert.equal(provider.listings, 1);

    clock.time += 30 * ONE_DAY;
    provider.editions = [edition('9788497596671'), edition('9788466356961')];
    assert.equal((await list()).length, 2);
    assert.equal(provider.listings, 2);
  });

  test('gives the known editions when the provider fails later on', async () => {
    provider.editions = [edition('9788497596671')];
    await list();

    clock.time += 30 * ONE_DAY;
    provider.error = new MetadataProviderUnavailableException('fake', new Error('down'));

    assert.deepEqual(await list(), ['9788497596671']);
  });

  test('fails when the provider has never answered', async () => {
    provider.error = new MetadataProviderUnavailableException('fake', new Error('down'));

    await assert.rejects(list(), MetadataProviderUnavailableException);
  });

  test('fails when the book is not in the catalog', async () => {
    await assert.rejects(
      useCase.execute({ bookId: BookId.generate().toPrimitives(), userId, language: 'es' }),
      NotFoundException,
    );
  });
});
