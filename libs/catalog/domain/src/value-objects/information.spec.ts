import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toBookFormat } from './book-format';
import { createBookInformation } from './book-information';
import { createEditionInformation } from './edition-information';

test('knows the usual formats of a book, in several languages', () => {
  const formats: [string, string | undefined][] = [
    ['Hardcover', 'hardcover'],
    ['Tapa dura', 'hardcover'],
    ['Paperback', 'paperback'],
    ['Tapa blanda', 'paperback'],
    ['mass market paperback', 'pocket'],
    ['Libro de bolsillo', 'pocket'],
    ['Ebook', 'ebook'],
    ['Audio CD', 'audiobook'],
    ['Okładka twarda', undefined],
    ['', undefined],
  ];

  for (const [text, format] of formats) {
    assert.equal(toBookFormat(text), format, text);
  }
});

test('takes the year a book was first published', () => {
  assert.equal(
    createBookInformation({ firstPublishDate: 'October 1969' }).firstPublishedYear,
    1969,
  );
  assert.equal(createBookInformation({ firstPublishDate: '1986' }).firstPublishedYear, 1986);
  assert.equal(
    createBookInformation({ firstPublishDate: 'unknown' }).firstPublishedYear,
    undefined,
  );
  assert.equal(createBookInformation({}).firstPublishedYear, undefined);
});

test('keeps only the details of an edition that make sense', () => {
  assert.deepEqual(
    createEditionInformation({
      description: '  **Edición** de bolsillo ',
      pageCount: 304,
      physicalFormat: 'mass market paperback',
      series: ['Las crónicas de Dune ; 2', 'Otra'],
    }),
    {
      pageCount: 304,
      format: 'pocket',
      series: 'Las crónicas de Dune, 2',
      descriptions: [
        {
          source: 'open-library',
          language: undefined,
          text: 'Edición de bolsillo',
          url: undefined,
        },
      ],
    },
  );

  for (const pageCount of [0, -3, 2.5, 50_000]) {
    assert.equal(createEditionInformation({ pageCount }).pageCount, undefined, String(pageCount));
  }
});

test('keeps the synopsis of Open Library and one from Wikipedia for each language it knows', () => {
  const { descriptions } = createBookInformation(
    {
      description:
        'Paul Atreides llega a Arrakis con su familia y la casa de los Atreides para gobernar el planeta.',
    },
    [
      {
        language: 'es',
        text: ' Dune es una novela\n de ciencia ficción. ',
        url: 'https://es.wikipedia.org/wiki/Dune',
      },
      { language: 'es', text: 'Otra', url: 'https://es.wikipedia.org/wiki/Otra' },
      { language: 'en', text: 'Dune is a novel.', url: 'https://es.wikipedia.org/wiki/Dune' },
      { language: 'fr', text: 'Dune est un roman.', url: 'https://fr.wikipedia.org/wiki/Dune' },
      { language: 'en', text: '', url: 'https://en.wikipedia.org/wiki/Dune' },
      { language: 'en', text: 'Dune is a novel.', url: 'http://en.wikipedia.org/wiki/Dune' },
    ],
  );

  assert.deepEqual(descriptions, [
    {
      source: 'open-library',
      language: 'es',
      text: 'Paul Atreides llega a Arrakis con su familia y la casa de los Atreides para gobernar el planeta.',
      url: undefined,
    },
    {
      source: 'wikipedia',
      language: 'es',
      text: 'Dune es una novela de ciencia ficción.',
      url: 'https://es.wikipedia.org/wiki/Dune',
    },
  ]);
  assert.deepEqual(createBookInformation({}).descriptions, []);
});
