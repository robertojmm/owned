import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { InvalidIsbnException, UserId } from '@owned/shared-kernel';

import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import type { BookMatch } from '../ports/metadata-provider';
import {
  FakeCoverSearches,
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { FindEditionUseCase } from './find-edition.use-case';

const userId = UserId.generate().toPrimitives();
const isbn = '9788466345347';

const it: BookMatch = {
  book: {
    source: { provider: 'open-library', bookId: 'OL81613W' },
    title: 'It',
    authors: ['Stephen King'],
  },
  edition: { title: 'It', publisher: 'Debolsillo', publishedYear: 2017 },
};

function setUp(match?: BookMatch) {
  const uow = new FakeUnitOfWork();
  const catalog = new InMemoryCatalogRepository();
  const provider = new FakeMetadataProvider(uow);
  const coverSearches = new FakeCoverSearches();
  provider.match = match;

  return {
    catalog,
    provider,
    coverSearches,
    useCase: new FindEditionUseCase(catalog, provider, uow, coverSearches),
  };
}

describe('FindEditionUseCase', () => {
  test('asks the provider for an unknown edition, and keeps it', async () => {
    const { catalog, provider, useCase } = setUp(it);

    const edition = await useCase.execute({ isbn, userId, canShare: false });

    assert.equal(edition.isbn, isbn);
    assert.equal(edition.title, 'It');
    assert.equal(edition.publisher, 'Debolsillo');
    assert.deepEqual(edition.book.authors, ['Stephen King']);
    assert.deepEqual([...catalog.entries.keys()], [isbn]);
    assert.deepEqual(provider.requestedWithinTransaction, [false]);
  });

  test('asks the provider only once, however the ISBN is written', async () => {
    const { provider, useCase } = setUp(it);

    const first = await useCase.execute({ isbn, userId, canShare: false });
    const second = await useCase.execute({ isbn: '84-663-4534-5', userId, canShare: false });

    assert.deepEqual(second, first);
    assert.deepEqual(provider.requested, [isbn]);
  });

  test('asks for a borrowed cover when the new edition has none of its own', async () => {
    const { catalog, coverSearches, useCase } = setUp(it);

    await useCase.execute({ isbn, userId, canShare: false });
    await useCase.execute({ isbn, userId, canShare: false });

    const [entry] = catalog.entries.values();
    assert.deepEqual(coverSearches.requested, [entry?.book.id.toPrimitives()]);
  });

  test('asks for no cover when the new edition brings its own', async () => {
    const { coverSearches, useCase } = setUp({
      ...it,
      edition: { ...it.edition, coverUrl: 'https://covers.openlibrary.org/b/id/1-M.jpg' },
    });

    await useCase.execute({ isbn, userId, canShare: false });

    assert.deepEqual(coverSearches.requested, []);
  });

  test('fails when nobody knows the edition, keeping nothing', async () => {
    const { catalog, useCase } = setUp();

    await assert.rejects(useCase.execute({ isbn, userId, canShare: false }), NotFoundException);
    assert.equal(catalog.entries.size, 0);
  });

  test('does not take a failure of the provider for an unknown edition', async () => {
    const { catalog, provider, useCase } = setUp(it);
    provider.error = new MetadataProviderUnavailableException('open-library', new Error('down'));

    await assert.rejects(
      useCase.execute({ isbn, userId, canShare: false }),
      MetadataProviderUnavailableException,
    );
    assert.equal(catalog.entries.size, 0);
  });

  test('rejects an invalid ISBN without asking anybody', async () => {
    const { provider, useCase } = setUp(it);

    await assert.rejects(
      useCase.execute({ isbn: '9788466345348', userId, canShare: false }),
      InvalidIsbnException,
    );
    assert.deepEqual(provider.requested, []);
  });
});
