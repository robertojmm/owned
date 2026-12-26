import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { Clock } from '@owned/domain-driven-design-application';
import { BookId, Isbn } from '@owned/shared-kernel';

import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import { EditionsFetcher } from '../services/editions-fetcher';
import {
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { BorrowCoverUseCase } from './borrow-cover.use-case';

const ONE_DAY = 24 * 60 * 60 * 1000;
const COVER = 'https://covers.openlibrary.org/b/id/7-M.jpg';

class FakeClock extends Clock {
  time = Date.UTC(2026, 11, 26);

  now(): Date {
    return new Date(this.time);
  }
}

describe('BorrowCoverUseCase', () => {
  let clock: FakeClock;
  let catalog: InMemoryCatalogRepository;
  let provider: FakeMetadataProvider;
  let useCase: BorrowCoverUseCase;
  let bookId: string;

  beforeEach(async () => {
    const uow = new FakeUnitOfWork();
    clock = new FakeClock();
    catalog = new InMemoryCatalogRepository();
    provider = new FakeMetadataProvider(uow);
    useCase = new BorrowCoverUseCase(catalog, new EditionsFetcher(catalog, provider, uow, clock));

    const book = await catalog.findOrAddBook({
      source: { provider: 'open-library', bookId: 'OL893461W' },
      title: 'Dune',
      authors: ['Frank Herbert'],
    });
    bookId = book.id.toPrimitives();
    provider.editions = [
      {
        isbn: Isbn.fromString('9788466356961'),
        details: { title: 'Dune', coverUrl: COVER, isCoverBorrowed: true },
      },
    ];
  });

  test('lists the editions of the book, which lend it their covers', async () => {
    await useCase.execute({ bookId });

    assert.equal(provider.listings, 1);
    assert.equal(catalog.entries.get('9788466356961')?.edition.coverUrl, COVER);
  });

  test('asks nobody when the editions were listed a short while ago', async () => {
    await useCase.execute({ bookId });
    clock.time += 29 * ONE_DAY;

    await useCase.execute({ bookId });

    assert.equal(provider.listings, 1);
  });

  test('asks nobody for a book that is not in the catalog', async () => {
    await useCase.execute({ bookId: BookId.generate().toPrimitives() });

    assert.equal(provider.listings, 0);
  });

  test('fails when the provider does, so that the queue tries again', async () => {
    provider.error = new MetadataProviderUnavailableException('fake', new Error('down'));

    await assert.rejects(useCase.execute({ bookId }), MetadataProviderUnavailableException);
  });
});
