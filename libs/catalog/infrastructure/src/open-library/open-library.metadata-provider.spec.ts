import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { type BookMatch, MetadataProviderUnavailableException } from '@owned/catalog-application';
import { Isbn } from '@owned/shared-kernel';

import { OpenLibraryMetadataProvider } from './open-library.metadata-provider';

const ISBN = Isbn.fromString('9788466356961');

const cover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;

const openLibrary = (bookId: string) => ({ provider: 'open-library', bookId });

const BOOKS: Record<string, BookMatch> = {
  '9788466357005': {
    book: {
      source: openLibrary('OL893516W'),
      title: 'Children of Dune',
      authors: ['Frank Herbert'],
    },
    edition: {
      title: 'Hijos de Dune. Nueva Edición / Children of Dune',
      subtitle: undefined,
      publisher: 'Penguin Random House Grupo Editorial',
      publishedYear: 2021,
      language: 'es',
      coverUrl: undefined,
    },
  },
  '9788418037016': {
    book: {
      source: openLibrary('OL21745884W'),
      title: 'Project Hail Mary',
      authors: ['Andy Weir'],
    },
    edition: {
      title: 'Proyecto Hail Mary',
      subtitle: undefined,
      publisher: 'Nova',
      publishedYear: 2021,
      language: 'es',
      coverUrl: cover(11482074),
    },
  },
  '9788466376969': {
    book: {
      source: openLibrary('OL38037162W'),
      title: 'Dune (Edición Película) / Dune (Movie Tie-In)',
      authors: ['Frank Herbert'],
    },
    edition: {
      title: 'Dune (Edición Película) / Dune (Movie Tie-In)',
      subtitle: undefined,
      publisher: 'Penguin Random House Grupo Editorial',
      publishedYear: 2024,
      language: 'es',
      coverUrl: undefined,
    },
  },
  '9788466356961': {
    book: {
      source: openLibrary('OL893461W'),
      title: 'Dune Messiah',
      authors: ['Frank Herbert'],
    },
    edition: {
      title: 'El mesías de Dune',
      subtitle: undefined,
      publisher: 'Debolsillo',
      publishedYear: 2021,
      language: undefined,
      coverUrl: cover(14060987),
    },
  },
  '9788466345347': {
    book: { source: openLibrary('OL81613W'), title: 'It', authors: ['Stephen King'] },
    edition: {
      title: 'It',
      subtitle: undefined,
      publisher: 'Debolsillo',
      publishedYear: 2017,
      language: undefined,
      coverUrl: cover(13145497),
    },
  },
  '9788401352485': {
    book: { source: openLibrary('OL16002468W'), title: '11/22/63', authors: ['Stephen King'] },
    edition: {
      title: '22-11-63',
      subtitle: undefined,
      publisher: 'Plaza & Janés',
      publishedYear: 2012,
      language: undefined,
      coverUrl: cover(7151368),
    },
  },
  '9788415922940': {
    book: {
      source: openLibrary('OL8783806W'),
      title: 'バガボンド(1)',
      authors: ['井上雄彦 (Takehiko Inoue)'],
    },
    edition: {
      title: 'Vagabond 01',
      subtitle: undefined,
      publisher: 'Editorial Ivrea',
      publishedYear: 2013,
      language: undefined,
      coverUrl: cover(13007357),
    },
  },
};

const BOOK = {
  source: openLibrary('OL893461W'),
  title: 'Dune Messiah',
  authors: ['Frank Herbert'],
};

const NOT_FOUND = ['9788466394697', '9788466378208'];

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', `${name}.json`), 'utf8');

function setUp(
  respond: (init?: RequestInit) => Response | Promise<Response>,
  timeoutInMs?: number,
) {
  const requests: URL[] = [];
  const provider = new OpenLibraryMetadataProvider({
    fetch: async (url, init) => {
      requests.push(new URL(String(url)));
      return respond(init);
    },
    timeoutInMs,
  });

  return { provider, requests };
}

const respondWith = (...docs: object[]) => setUp(() => Response.json({ docs })).provider;

describe('OpenLibraryMetadataProvider', () => {
  describe('finding by ISBN', () => {
    for (const [isbn, expected] of Object.entries(BOOKS)) {
      test(`${isbn}: ${expected.edition.title}`, async () => {
        const { provider, requests } = setUp(() => new Response(fixture(`isbn-${isbn}`)));

        assert.deepEqual(await provider.findByIsbn(Isbn.fromString(isbn)), expected);
        assert.equal(requests.length, 1);
        assert.equal(requests[0].searchParams.get('isbn'), isbn);
      });
    }

    for (const isbn of NOT_FOUND) {
      test(`${isbn}: not found`, async () => {
        const { provider } = setUp(() => new Response(fixture(`isbn-${isbn}`)));

        assert.equal(await provider.findByIsbn(Isbn.fromString(isbn)), undefined);
      });
    }

    test('does not take the details of another edition', async () => {
      const provider = respondWith({
        key: '/works/OL1W',
        title: 'Dune Messiah',
        editions: { docs: [{ title: 'Otra', isbn: ['9788497596671'], publisher: ['Otra'] }] },
      });

      const match = await provider.findByIsbn(ISBN);

      assert.equal(match?.edition.title, 'Dune Messiah');
      assert.equal(match?.edition.publisher, undefined);
    });

    test('copes with missing and useless details', async () => {
      const provider = respondWith({
        key: '/works/OL1W',
        title: 'It',
        editions: {
          docs: [
            {
              isbn: [ISBN.toPrimitives()],
              publish_date: ['s.f.', 'agosto de 1987'],
              language: ['und', 'cat'],
              cover_i: -1,
            },
          ],
        },
      });

      assert.deepEqual(await provider.findByIsbn(ISBN), {
        book: { source: openLibrary('OL1W'), title: 'It', authors: [] },
        edition: {
          title: 'It',
          subtitle: undefined,
          publisher: undefined,
          publishedYear: 1987,
          language: 'ca',
          coverUrl: undefined,
        },
      });
    });
  });

  describe('searching by title', () => {
    test('shows the cover of the book when its edition has none', async () => {
      const provider = respondWith({
        key: '/works/OL1W',
        title: 'It',
        cover_i: 7,
        editions: { docs: [{ title: 'It', isbn: [ISBN.toPrimitives()] }] },
      });

      const [match] = await provider.searchByTitle({ text: 'it', language: 'es' });

      assert.equal(match?.edition.coverUrl, cover(7));
      assert.equal(match?.edition.isCoverBorrowed, true);
    });

    test('gives each book with its edition in the language of the user', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('title-dune')));

      const matches = await provider.searchByTitle({ text: 'dune', language: 'es' });

      assert.equal(matches.length, 10);
      assert.deepEqual(
        matches.slice(0, 3).map(({ book, edition }) => [book.title, edition.title]),
        [
          ['Dune', 'Dune / Dune'],
          ['Dune Messiah', 'El Mesias De Dune / Dune Messiah'],
          ['Children of Dune', 'Hijos De Dune/Children of Dune'],
        ],
      );
      assert.equal(requests[0].searchParams.get('q'), 'dune');
      assert.equal(requests[0].searchParams.get('lang'), 'es');
    });

    test('searches very short texts by title, as Open Library rejects them otherwise', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('title-dune')));

      await provider.searchByTitle({ text: 'it ', language: 'es' });

      assert.equal(requests[0].searchParams.get('title'), 'it');
      assert.equal(requests[0].searchParams.get('q'), null);
    });

    test('gives nothing when Open Library rejects the text', async () => {
      const { provider } = setUp(() => new Response('{"detail":[]}', { status: 422 }));

      assert.deepEqual(await provider.searchByTitle({ text: '((((', language: 'es' }), []);
      await assert.rejects(provider.findByIsbn(ISBN), MetadataProviderUnavailableException);
    });

    test('gives nothing when there are no results', async () => {
      const { provider } = setUp(() => new Response(fixture('title-without-results')));

      assert.deepEqual(await provider.searchByTitle({ text: 'asdkjhqwe', language: 'es' }), []);
    });

    test('cleans up the texts', async () => {
      const provider = respondWith({
        key: '/works/OL1W',
        title: ' El nombre  de la ballena',
        author_name: ['Marcelo  Birmajer ', ' '],
        editions: {
          docs: [{ title: 'El nombre de la ballena\n     Colección infantil', publisher: [' '] }],
        },
      });

      const [{ book, edition }] = await provider.searchByTitle({ text: 'ballena', language: 'es' });

      assert.equal(book.title, 'El nombre de la ballena');
      assert.deepEqual(book.authors, ['Marcelo Birmajer']);
      assert.equal(edition.title, 'El nombre de la ballena Colección infantil');
      assert.equal(edition.publisher, undefined);
    });

    test('leaves out books without any title', async () => {
      const provider = respondWith({ key: '/works/OL1W' }, { key: '/works/OL2W', title: 'It' });

      const matches = await provider.searchByTitle({ text: 'it', language: 'es' });

      assert.deepEqual(
        matches.map(({ book }) => book.title),
        ['It'],
      );
    });
  });

  describe('finding a book by its id', () => {
    test('gives its title and authors', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('book-dune-messiah')));

      assert.deepEqual(await provider.findBook(openLibrary('OL893461W')), BOOK);
      assert.equal(requests[0].searchParams.get('q'), 'key:/works/OL893461W');
    });

    test('gives nothing when there is no such book', async () => {
      assert.equal(await respondWith().findBook(openLibrary('OL1W')), undefined);
    });

    test('does not ask for what cannot be an id of Open Library', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('book-dune-messiah')));

      for (const source of [
        openLibrary('OL1W OR title:dune'),
        openLibrary('../admin'),
        { provider: 'google-books', bookId: 'OL893461W' },
      ]) {
        assert.equal(await provider.findBook(source), undefined);
        assert.deepEqual(await provider.findEditions({ ...BOOK, source }), []);
      }
      assert.equal(requests.length, 0);
    });
  });

  describe('listing the editions of a book', () => {
    test('gives those with an ISBN, each one once', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('editions-dune-messiah')));

      const editions = await provider.findEditions(BOOK);
      const codes = editions.map(({ isbn }) => isbn.toPrimitives());

      assert.equal(requests[0].pathname, '/works/OL893461W/editions.json');
      assert.equal(codes.length, 77);
      assert.equal(new Set(codes).size, codes.length);
      assert.deepEqual(editions[codes.indexOf('9788497596671')].details, {
        title: 'El Mesias De Dune / Dune Messiah',
        subtitle: undefined,
        publisher: 'Debolsillo',
        publishedYear: 2003,
        language: 'es',
        coverUrl: cover(5277575),
      });
      assert.ok(codes.includes('9788401469329'), 'from its ISBN-10');
    });

    test('lends a cover to editions without one: the newest in their language, else in English', async () => {
      const { provider } = setUp(() => new Response(fixture('editions-children-of-dune')));
      const editions = await provider.findEditions({
        source: openLibrary('OL893516W'),
        title: 'Children of Dune',
        authors: ['Frank Herbert'],
      });
      const coverOf = (code: string) => {
        const { details } = editions.find(({ isbn }) => isbn.toPrimitives() === code) ?? {};
        return [details?.coverUrl, details?.isCoverBorrowed];
      };

      assert.deepEqual(coverOf('9788466357005'), [cover(7280599), true]);
      assert.deepEqual(coverOf('9787559411174'), [cover(14613340), true]);
      assert.deepEqual(coverOf('9789994737505'), [cover(14613340), true]);
      assert.deepEqual(coverOf('9780593548455'), [cover(14613340), undefined]);
    });

    test('lends no cover when there is none in their language nor in English', async () => {
      const { provider } = setUp(() =>
        Response.json({
          entries: [
            { isbn_13: ['9782266320481'], languages: [{ key: '/languages/fre' }], covers: [111] },
            { isbn_13: ['9783453317178'], languages: [{ key: '/languages/ger' }] },
          ],
        }),
      );

      assert.deepEqual(
        (await provider.findEditions(BOOK)).map(({ isbn, details }) => [
          isbn.toPrimitives(),
          details.coverUrl,
          details.isCoverBorrowed,
        ]),
        [
          ['9782266320481', cover(111), undefined],
          ['9783453317178', undefined, undefined],
        ],
      );
    });

    test('copes with missing and useless details', async () => {
      const { provider } = setUp(() =>
        Response.json({
          entries: [
            {},
            { title: 'Sin ISBN' },
            { isbn_13: ['nada', '9788466356961'], covers: [null, -1] },
          ],
        }),
      );

      assert.deepEqual(
        (await provider.findEditions(BOOK)).map(({ isbn, details }) => [
          isbn.toPrimitives(),
          details.title,
          details.coverUrl,
        ]),
        [['9788466356961', 'Dune Messiah', undefined]],
      );
    });
  });

  describe('telling about a book and its edition', () => {
    test('gives the synopsis of the book and when it was first published', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('work-dune-messiah')));

      const information = await provider.findBookInformation(BOOK.source);

      assert.equal(requests[0].pathname, '/works/OL893461W.json');
      assert.match(information?.description ?? '', /^\*\*Book Two in the Magnificent Dune/);
      assert.equal(information?.firstPublishDate, undefined);
    });

    test('gives the pages, the format and the series of an edition', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('edition-9788466356961')));

      assert.deepEqual(await provider.findEditionInformation(ISBN), {
        description: undefined,
        pageCount: 304,
        physicalFormat: 'mass market paperback',
        series: undefined,
      });
      assert.equal(requests[0].pathname, '/isbn/9788466356961.json');
    });

    test('reads synopses kept as text or as objects', async () => {
      for (const description of ['Plain', { type: '/type/text', value: 'Plain' }]) {
        const { provider } = setUp(() =>
          Response.json({
            key: '/works/OL893461W',
            description,
            first_publish_date: 'October 1969',
          }),
        );

        assert.equal((await provider.findBookInformation(BOOK.source))?.description, 'Plain');
        assert.equal((await provider.findEditionInformation(ISBN))?.description, 'Plain');
      }
    });

    test('gives nothing for what Open Library does not have', async () => {
      const { provider } = setUp(() => Response.json({ error: 'notfound' }, { status: 404 }));

      assert.equal(await provider.findBookInformation(BOOK.source), undefined);
      assert.equal(await provider.findEditionInformation(ISBN), undefined);
    });

    test('does not ask for what cannot be an id of Open Library', async () => {
      const { provider, requests } = setUp(() => new Response(fixture('work-dune-messiah')));

      assert.equal(await provider.findBookInformation(openLibrary('../admin')), undefined);
      assert.equal(requests.length, 0);
    });
  });

  describe('being unavailable is not the same as not finding', () => {
    const FAILURES: Record<string, () => Response | Promise<Response>> = {
      'the server fails': () => new Response('', { status: 503 }),
      'there are too many requests': () => new Response('', { status: 429 }),
      'the answer is not JSON': () => new Response('<html>'),
      'the answer has another shape': () => Response.json({ error: 'changed' }),
      'the connection fails': () => Promise.reject(new TypeError('fetch failed')),
    };

    for (const [name, respond] of Object.entries(FAILURES)) {
      test(`when ${name}`, async () => {
        const { provider } = setUp(respond);

        await assert.rejects(provider.findByIsbn(ISBN), MetadataProviderUnavailableException);
        await assert.rejects(provider.findBook(BOOK.source), MetadataProviderUnavailableException);
        await assert.rejects(provider.findEditions(BOOK), MetadataProviderUnavailableException);
        await assert.rejects(
          provider.findBookInformation(BOOK.source),
          MetadataProviderUnavailableException,
        );
        await assert.rejects(
          provider.findEditionInformation(ISBN),
          MetadataProviderUnavailableException,
        );
        await assert.rejects(
          provider.searchByTitle({ text: 'it', language: 'es' }),
          MetadataProviderUnavailableException,
        );
      });
    }

    test('when it takes too long', async () => {
      const { provider } = setUp(
        init =>
          new Promise((_, reject) => {
            const keepAlive = setTimeout(() => {}, 5_000);
            init?.signal?.addEventListener('abort', () => {
              clearTimeout(keepAlive);
              reject(init.signal?.reason);
            });
          }),
        10,
      );

      await assert.rejects(provider.findByIsbn(ISBN), MetadataProviderUnavailableException);
    });
  });
});
