import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { UserId } from '@owned/shared-kernel';

import type { BookMatch } from '../ports/metadata-provider';
import {
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { SearchBooksQuery } from './search-books.query';

const it: BookMatch = {
  book: {
    source: { provider: 'open-library', bookId: 'OL81613W' },
    title: 'It',
    authors: ['Stephen King'],
  },
  edition: { title: 'It' },
};
const search = { text: 'it', language: 'es', userId: UserId.generate().toPrimitives() };

function setUp() {
  const catalog = new InMemoryCatalogRepository();
  const provider = new FakeMetadataProvider(new FakeUnitOfWork());
  provider.match = it;

  return { catalog, query: new SearchBooksQuery(catalog, provider) };
}

describe('SearchBooksQuery', () => {
  test('gives the id of the books the catalog already has', async () => {
    const { catalog, query } = setUp();
    const { id } = await catalog.findOrAddBook(it.book);

    assert.deepEqual(await query.execute(search), [
      { ...it, book: { ...it.book, id: id.toPrimitives() } },
    ]);
  });

  test('leaves the unknown books as the provider gives them', async () => {
    assert.deepEqual(await setUp().query.execute(search), [it]);
  });
});
