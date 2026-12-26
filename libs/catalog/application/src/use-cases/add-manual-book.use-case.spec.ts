import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { InvalidIsbnException, UserId } from '@owned/shared-kernel';

import { EditionAlreadyKnownException } from '../exceptions/edition-already-known.exception';
import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import { GetBookQuery } from '../queries/get-book.query';
import { SearchBooksQuery } from '../queries/search-books.query';
import {
  FakeCoverSearches,
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { AddManualBookUseCase } from './add-manual-book.use-case';
import { FindEditionUseCase } from './find-edition.use-case';

const isbn = '9788466345347';
const userId = UserId.generate().toPrimitives();
const stranger = UserId.generate().toPrimitives();

const stories = {
  userId,
  isShared: false,
  title: ' Cuentos  de casa ',
  authors: ['Ana Pérez'],
  edition: { isbn, publisher: 'Nova', publishedYear: 1990 },
};

const fromProvider = {
  book: {
    source: { provider: 'open-library', bookId: 'OL1W' },
    title: 'Tales',
    authors: ['Ana Pérez'],
  },
  edition: { title: 'Cuentos' },
};

describe('A book added by hand', () => {
  let catalog: InMemoryCatalogRepository;
  let provider: FakeMetadataProvider;
  let add: AddManualBookUseCase;
  let find: FindEditionUseCase;
  let get: GetBookQuery;
  let search: SearchBooksQuery;

  beforeEach(() => {
    const uow = new FakeUnitOfWork();
    catalog = new InMemoryCatalogRepository();
    provider = new FakeMetadataProvider(uow);
    add = new AddManualBookUseCase(catalog, uow);
    find = new FindEditionUseCase(catalog, provider, uow, new FakeCoverSearches());
    get = new GetBookQuery(catalog);
    search = new SearchBooksQuery(catalog, provider);
  });

  test('is found by its ISBN, with what its reader wrote', async () => {
    const { id } = await add.execute(stories);
    provider.match = fromProvider;

    const found = await find.execute({ isbn, userId, canShare: false });

    assert.equal(found.title, 'Cuentos de casa');
    assert.equal(found.publisher, 'Nova');
    assert.equal(found.publishedYear, 1990);
    assert.equal(found.book.id, id);
    assert.deepEqual(provider.requested, []);
    assert.equal(
      (await find.execute({ isbn, userId: stranger, canShare: false })).title,
      'Cuentos',
    );
  });

  test('may lack an ISBN', async () => {
    const { id } = await add.execute({ ...stories, edition: undefined });

    assert.deepEqual(await get.execute({ id, userId, canShare: false }), {
      id,
      title: 'Cuentos de casa',
      authors: ['Ana Pérez'],
      isManual: true,
      isEditable: true,
      isCommon: false,
    });
  });

  test('is only for its reader, unless it is shared', async () => {
    const own = await add.execute(stories);
    const shared = await add.execute({ ...stories, isShared: true, edition: undefined });

    await assert.rejects(
      get.execute({ id: own.id, userId: stranger, canShare: false }),
      NotFoundException,
    );
    assert.equal(
      (await get.execute({ id: shared.id, userId: stranger, canShare: false })).id,
      shared.id,
    );
  });

  test('cannot have an ISBN that is already known, nor a wrong one', async () => {
    await add.execute(stories);

    await assert.rejects(add.execute(stories), EditionAlreadyKnownException);
    await assert.rejects(
      add.execute({ ...stories, edition: { isbn: '9788466345348' } }),
      InvalidIsbnException,
    );
    assert.equal(catalog.manualBooks.length, 1);
  });

  test('comes first in the search, even when the provider fails', async () => {
    const { id } = await add.execute(stories);
    provider.match = fromProvider;
    const input = { text: 'Cuentos', language: 'es', userId };

    const results = await search.execute(input);
    assert.deepEqual(results[0].book, { id, title: 'Cuentos de casa', authors: ['Ana Pérez'] });
    assert.deepEqual(results[1], fromProvider);

    provider.error = new MetadataProviderUnavailableException('fake', new Error('down'));
    assert.equal((await search.execute(input)).length, 1);
    await assert.rejects(
      search.execute({ ...input, userId: stranger }),
      MetadataProviderUnavailableException,
    );
  });
});
