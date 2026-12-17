import assert from 'node:assert/strict';
import { test } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';

import {
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogRepository,
} from '../test-support/fakes';
import { FindBookUseCase } from './find-book.use-case';

const source = { provider: 'open-library', bookId: 'OL81613W' };

function setUp() {
  const uow = new FakeUnitOfWork();
  const provider = new FakeMetadataProvider(uow);

  return {
    provider,
    useCase: new FindBookUseCase(new InMemoryCatalogRepository(), provider, uow),
  };
}

test('asks the provider for an unknown book only once', async () => {
  const { provider, useCase } = setUp();
  provider.match = {
    book: { source, title: 'It', authors: ['Stephen King'] },
    edition: { title: 'It' },
  };

  const first = await useCase.execute(source);
  const second = await useCase.execute(source);

  assert.equal(first.title, 'It');
  assert.deepEqual(first.authors, ['Stephen King']);
  assert.deepEqual(second, first);
  assert.deepEqual(provider.requested, [source.bookId]);
});

test('fails when the provider does not have the book', async () => {
  await assert.rejects(setUp().useCase.execute(source), NotFoundException);
});
