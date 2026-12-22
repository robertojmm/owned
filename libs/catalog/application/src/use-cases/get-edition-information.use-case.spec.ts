import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { Book, Edition } from '@owned/catalog-domain';
import { Clock, NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, Isbn, UserId } from '@owned/shared-kernel';

import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import {
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogInformationRepository,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { GetEditionInformationUseCase } from './get-edition-information.use-case';

const userId = UserId.generate().toPrimitives();
const ISBN = '9788466356961';
const ONE_DAY = 24 * 60 * 60 * 1000;
const ENGLISH =
  'Dune Messiah continues the story of Paul Atreides, better known and feared as the man christened Muad Dib.';
const SPANISH =
  'Paul Atreides se ha convertido en emperador del universo conocido, pero su poder es más de lo que un hombre puede soportar.';

class FakeClock extends Clock {
  time = Date.UTC(2026, 11, 22);

  now(): Date {
    return new Date(this.time);
  }
}

describe('GetEditionInformationUseCase', () => {
  let clock: FakeClock;
  let uow: FakeUnitOfWork;
  let catalog: InMemoryCatalogRepository;
  let information: InMemoryCatalogInformationRepository;
  let provider: FakeMetadataProvider;
  let useCase: GetEditionInformationUseCase;

  const get = (language = 'es', isbn = ISBN) => useCase.execute({ isbn, userId, language });

  beforeEach(async () => {
    uow = new FakeUnitOfWork();
    clock = new FakeClock();
    catalog = new InMemoryCatalogRepository();
    information = new InMemoryCatalogInformationRepository();
    provider = new FakeMetadataProvider(uow);
    useCase = new GetEditionInformationUseCase(catalog, information, provider, uow, clock);

    await catalog.findOrAdd(Isbn.fromString(ISBN), {
      book: {
        source: { provider: 'open-library', bookId: 'OL893461W' },
        title: 'Dune Messiah',
        authors: ['Frank Herbert'],
      },
      edition: { title: 'El mesías de Dune' },
    });
    provider.bookInformation = { description: `**${ENGLISH}**`, firstPublishDate: 'October 1969' };
    provider.editionInformation = {
      pageCount: 304,
      physicalFormat: 'mass market paperback',
      series: ['Las crónicas de Dune ; 2'],
    };
  });

  test('tells about the book and its edition, asking for them once', async () => {
    const expected = {
      description: ENGLISH,
      descriptionLanguage: 'en',
      firstPublishedYear: 1969,
      pageCount: 304,
      format: 'pocket',
      series: 'Las crónicas de Dune, 2',
    };

    assert.deepEqual(await get(), expected);
    assert.deepEqual(await get(), expected);
    assert.deepEqual(provider.informationRequests, ['OL893461W', ISBN]);
  });

  test('prefers the synopsis in the language of the reader', async () => {
    provider.editionInformation = { description: SPANISH };

    assert.equal((await get('es')).description, SPANISH);
    assert.equal((await get('en')).description, ENGLISH);
    assert.equal((await get('fr')).descriptionLanguage, 'es');
  });

  test('remembers when there is nothing to tell', async () => {
    provider.bookInformation = undefined;
    provider.editionInformation = undefined;

    assert.deepEqual(await get(), {
      description: undefined,
      descriptionLanguage: undefined,
      firstPublishedYear: undefined,
      pageCount: undefined,
      format: undefined,
      series: undefined,
    });
    await get();
    assert.equal(provider.informationRequests.length, 2);
  });

  test('asks again after a month, and keeps what it had when nobody answers', async () => {
    await get();
    clock.time += 31 * ONE_DAY;
    provider.error = new MetadataProviderUnavailableException('open-library', new Error('down'));

    assert.equal((await get()).pageCount, 304);
    assert.equal(provider.informationRequests.length, 4);

    provider.error = undefined;
    provider.editionInformation = { pageCount: 320 };

    assert.equal((await get()).pageCount, 320);
  });

  test('fails when nobody answers and nothing was kept', async () => {
    provider.error = new MetadataProviderUnavailableException('open-library', new Error('down'));

    await assert.rejects(get(), MetadataProviderUnavailableException);
  });

  test('does not ask while saving', async () => {
    const asked: boolean[] = [];
    const ask = provider.findBookInformation.bind(provider);
    provider.findBookInformation = async source => {
      asked.push(uow.isRunning);
      return ask(source);
    };

    await get();
    assert.deepEqual(asked, [false]);
  });

  test('has nothing to tell about books made by hand, without asking', async () => {
    const bookId = BookId.generate();
    const isbn = Isbn.fromString('9788497596671');

    await catalog.addManualBook(
      {
        book: new Book(bookId, { title: 'Mine', authors: [] }),
        edition: new Edition(isbn, bookId, { title: 'Mine' }),
      },
      UserId.fromString(userId),
    );

    assert.equal((await get('es', isbn.toPrimitives())).description, undefined);
    assert.deepEqual(provider.informationRequests, []);
  });

  test('is not found for unknown editions', async () => {
    await assert.rejects(get('es', '9788497596671'), NotFoundException);
  });
});
