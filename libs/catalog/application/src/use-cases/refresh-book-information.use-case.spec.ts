import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { Clock, NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import {
  FakeMetadataProvider,
  FakeSummaryProvider,
  FakeUnitOfWork,
  InMemoryCatalogInformationRepository,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { RefreshBookInformationUseCase } from './refresh-book-information.use-case';

const userId = UserId.generate().toPrimitives();
const ISBN = '9788466356961';
const NOW = new Date(Date.UTC(2026, 11, 26));
const YESTERDAY = new Date(Date.UTC(2026, 11, 25));
const ENGLISH =
  'Dune Messiah continues the story of Paul Atreides, better known and feared as the man christened Muad Dib.';
const WIKIPEDIA_ES = {
  language: 'es',
  text: 'El mesías de Dune es una novela de ciencia ficción escrita por Frank Herbert en 1969.',
  url: 'https://es.wikipedia.org/wiki/El_mes%C3%ADas_de_Dune',
};

class FakeClock extends Clock {
  now(): Date {
    return NOW;
  }
}

describe('RefreshBookInformationUseCase', () => {
  let catalog: InMemoryCatalogRepository;
  let information: InMemoryCatalogInformationRepository;
  let provider: FakeMetadataProvider;
  let summaries: FakeSummaryProvider;
  let useCase: RefreshBookInformationUseCase;
  let bookId: string;

  beforeEach(async () => {
    const uow = new FakeUnitOfWork();
    catalog = new InMemoryCatalogRepository();
    information = new InMemoryCatalogInformationRepository();
    provider = new FakeMetadataProvider(uow);
    summaries = new FakeSummaryProvider();
    useCase = new RefreshBookInformationUseCase(
      catalog,
      information,
      provider,
      summaries,
      uow,
      new FakeClock(),
    );

    const entry = await catalog.findOrAdd(Isbn.fromString(ISBN), {
      book: {
        source: { provider: 'open-library', bookId: 'OL893461W' },
        title: 'Dune Messiah',
        authors: ['Frank Herbert'],
      },
      edition: { title: 'El mesías de Dune' },
    });
    bookId = entry.book.id.toPrimitives();
    await information.saveBook(
      entry.book.id,
      { firstPublishedYear: 1969, descriptions: [] },
      YESTERDAY,
    );
    await information.saveEdition(
      Isbn.fromString(ISBN),
      { pageCount: 304, format: undefined, series: undefined, descriptions: [] },
      YESTERDAY,
    );
  });

  test('asks again about a book that was asked about yesterday, and tells what it found', async () => {
    provider.bookInformation = { description: ENGLISH, firstPublishDate: '1969' };
    summaries.summaries = [WIKIPEDIA_ES];

    assert.deepEqual(await useCase.execute({ bookId, userId }), {
      descriptions: [
        { source: 'open-library', language: 'en' },
        { source: 'wikipedia', language: 'es' },
      ],
      editionCount: 1,
    });
    assert.deepEqual(summaries.requests, ['OL893461W']);
    assert.deepEqual(information.books.get(bookId)?.fetchedAt, NOW);
  });

  test('leaves its editions to be asked about the next time someone opens them', async () => {
    await useCase.execute({ bookId, userId });

    const edition = information.editions.get(ISBN);
    assert.deepEqual(edition?.fetchedAt, new Date(0));
    assert.equal(edition?.information.pageCount, 304);
  });

  test('also brings the editions of the book, with the covers they borrow', async () => {
    const OTHER = '9788497596671';
    provider.editions = [
      {
        isbn: Isbn.fromString(OTHER),
        details: {
          title: 'El mesías de Dune',
          coverUrl: 'https://covers.openlibrary.org/b/id/5277575-M.jpg',
          isCoverBorrowed: true,
        },
      },
    ];

    const { editionCount } = await useCase.execute({ bookId, userId });

    const found = await catalog.findByIsbn(Isbn.fromString(OTHER), UserId.fromString(userId));
    assert.equal(found?.edition.isCoverBorrowed, true);
    assert.equal(editionCount, 1);
  });

  test('keeps what it had when Open Library does not answer', async () => {
    provider.error = new MetadataProviderUnavailableException('open-library', new Error('down'));

    await assert.rejects(useCase.execute({ bookId, userId }), MetadataProviderUnavailableException);
    assert.deepEqual(information.books.get(bookId)?.fetchedAt, YESTERDAY);
    assert.deepEqual(information.editions.get(ISBN)?.fetchedAt, YESTERDAY);
  });

  test('keeps the texts of Wikipedia when only Wikipedia fails', async () => {
    summaries.summaries = [WIKIPEDIA_ES];
    await useCase.execute({ bookId, userId });
    summaries.error = new Error('down');

    const { descriptions } = await useCase.execute({ bookId, userId });

    assert.deepEqual(descriptions, [{ source: 'wikipedia', language: 'es' }]);
  });

  test('does not know books that are not in the catalog', async () => {
    await assert.rejects(
      useCase.execute({ bookId: BookId.generate().toPrimitives(), userId }),
      NotFoundException,
    );
  });
});
