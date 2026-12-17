import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { MetadataProviderUnavailableException } from '@owned/catalog-application';

import {
  FakeTemporaryStore,
  FakeTimer,
  IT,
  KNOWN,
  OTHER_UNKNOWN,
  SEARCH,
  StubMetadataProvider,
  UNKNOWN,
} from '../test-support/decorators';
import { NotFoundCacheMetadataProviderDecorator } from './not-found-cache.metadata-provider-decorator';

describe('NotFoundCacheMetadataProviderDecorator', () => {
  let timer: FakeTimer;
  let store: FakeTemporaryStore;
  let stub: StubMetadataProvider;
  let provider: NotFoundCacheMetadataProviderDecorator;

  beforeEach(() => {
    timer = new FakeTimer(400);
    store = new FakeTemporaryStore(timer);
    stub = new StubMetadataProvider(timer);
    provider = new NotFoundCacheMetadataProviderDecorator('stub', stub, store);
  });

  test('gives what the provider knows', async () => {
    stub.match = IT;

    assert.deepEqual(await provider.findByIsbn(KNOWN), IT);
    assert.deepEqual(await provider.searchByTitle(SEARCH), [IT]);
  });

  test('remembers for a day what was not found', async () => {
    const oneDay = 60 * 60 * 24;

    assert.equal(await provider.findByIsbn(UNKNOWN), undefined);
    timer.advance(oneDay - 1);
    assert.equal(await provider.findByIsbn(UNKNOWN), undefined);
    assert.equal(stub.requestedAt.length, 1);

    stub.match = IT;
    timer.advance(1);
    assert.deepEqual(await provider.findByIsbn(UNKNOWN), IT);
  });

  test('remembers each ISBN on its own', async () => {
    await provider.findByIsbn(UNKNOWN);
    await provider.findByIsbn(OTHER_UNKNOWN);

    assert.equal(stub.requestedAt.length, 2);
  });

  test('does not remember the failures', async () => {
    stub.error = new MetadataProviderUnavailableException('stub', new Error('down'));
    await assert.rejects(provider.findByIsbn(KNOWN), MetadataProviderUnavailableException);

    stub.error = undefined;
    stub.match = IT;
    assert.deepEqual(await provider.findByIsbn(KNOWN), IT);
  });
});
