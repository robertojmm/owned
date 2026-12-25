import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { Book, Edition } from '@owned/catalog-domain';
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
import { GetEditionInformationUseCase } from './get-edition-information.use-case';

const userId = UserId.generate().toPrimitives();
const ISBN = '9788466356961';
const ONE_DAY = 24 * 60 * 60 * 1000;
const ENGLISH =
  'Dune Messiah continues the story of Paul Atreides, better known and feared as the man christened Muad Dib.';
const WIKIPEDIA_ES =
  'El mesías de Dune es una novela de ciencia ficción escrita por Frank Herbert en 1969.';
const WIKIPEDIA_EN =
  'Dune Messiah is a 1969 science fiction novel by American writer Frank Herbert.';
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
  let summaries: FakeSummaryProvider;
  let useCase: GetEditionInformationUseCase;

  const get = (language = 'es', isbn = ISBN) => useCase.execute({ isbn, userId, language });

  beforeEach(async () => {
    uow = new FakeUnitOfWork();
    clock = new FakeClock();
    catalog = new InMemoryCatalogRepository();
    information = new InMemoryCatalogInformationRepository();
    provider = new FakeMetadataProvider(uow);
    summaries = new FakeSummaryProvider();
    useCase = new GetEditionInformationUseCase(
      catalog,
      information,
      provider,
      summaries,
      uow,
      clock,
    );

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
      descriptionSource: undefined,
      descriptions: [{ text: ENGLISH, language: 'en', source: undefined }],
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

  test('falls back on what Wikipedia says about the book when there is no synopsis in the language', async () => {
    summaries.summaries = [
      { language: 'en', text: WIKIPEDIA_EN, url: 'https://en.wikipedia.org/wiki/Dune_Messiah' },
      {
        language: 'es',
        text: WIKIPEDIA_ES,
        url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
      },
    ];

    assert.deepEqual(await get('es'), {
      description: WIKIPEDIA_ES,
      descriptionLanguage: 'es',
      descriptionSource: {
        name: 'wikipedia',
        url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
      descriptions: [
        {
          text: WIKIPEDIA_ES,
          language: 'es',
          source: {
            name: 'wikipedia',
            url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
            license: 'CC BY-SA 4.0',
            licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
          },
        },
        { text: ENGLISH, language: 'en', source: undefined },
      ],
      firstPublishedYear: 1969,
      pageCount: 304,
      format: 'pocket',
      series: 'Las crónicas de Dune, 2',
    });
    assert.equal((await get('en')).description, ENGLISH);
    assert.deepEqual(summaries.requests, ['OL893461W']);
  });

  test('offers one synopsis for each language, the one shown first', async () => {
    provider.editionInformation = { description: SPANISH };
    summaries.summaries = [
      { language: 'en', text: WIKIPEDIA_EN, url: 'https://en.wikipedia.org/wiki/Dune_Messiah' },
      {
        language: 'es',
        text: WIKIPEDIA_ES,
        url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
      },
    ];

    const offered = async (language: string) =>
      (await get(language)).descriptions.map(({ text, language }) => [language, text]);

    assert.deepEqual(await offered('es'), [
      ['es', SPANISH],
      ['en', ENGLISH],
    ]);
    assert.deepEqual(await offered('en'), [
      ['en', ENGLISH],
      ['es', SPANISH],
    ]);
  });

  test('offers no synopsis whose language cannot be told, though it shows it when it is the only one', async () => {
    provider.bookInformation = { description: 'Muad Dib' };

    const information = await get('es');

    assert.equal(information.description, 'Muad Dib');
    assert.deepEqual(information.descriptions, []);
  });

  test('takes the English summary of Wikipedia before any other when nothing is in the language', async () => {
    provider.bookInformation = undefined;
    summaries.summaries = [
      {
        language: 'es',
        text: WIKIPEDIA_ES,
        url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
      },
      { language: 'en', text: WIKIPEDIA_EN, url: 'https://en.wikipedia.org/wiki/Dune_Messiah' },
    ];

    assert.equal((await get('fr')).description, WIKIPEDIA_EN);
  });

  test('keeps the summaries it had when Wikipedia does not answer', async () => {
    summaries.summaries = [
      {
        language: 'es',
        text: WIKIPEDIA_ES,
        url: 'https://es.wikipedia.org/wiki/El_mesías_de_Dune',
      },
    ];
    await get();
    clock.time += 31 * ONE_DAY;
    summaries.error = new Error('down');
    provider.editionInformation = { pageCount: 320 };

    const information = await get();

    assert.equal(information.description, WIKIPEDIA_ES);
    assert.equal(information.pageCount, 320);
  });

  test('tells about the book even when Wikipedia does not answer the first time', async () => {
    summaries.error = new Error('down');

    assert.equal((await get()).description, ENGLISH);
  });

  test('remembers when there is nothing to tell', async () => {
    provider.bookInformation = undefined;
    provider.editionInformation = undefined;

    assert.deepEqual(await get(), {
      description: undefined,
      descriptionLanguage: undefined,
      descriptionSource: undefined,
      descriptions: [],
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
