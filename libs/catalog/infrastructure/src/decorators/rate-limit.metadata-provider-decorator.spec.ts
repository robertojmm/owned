import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { MetadataProviderBusyException } from '@owned/catalog-application';

import {
  FakeTemporaryStore,
  FakeTimer,
  IT,
  KNOWN,
  SEARCH,
  StubMetadataProvider,
} from '../test-support/decorators';
import { RateLimitMetadataProviderDecorator } from './rate-limit.metadata-provider-decorator';

describe('RateLimitMetadataProviderDecorator', () => {
  let timer: FakeTimer;
  let store: FakeTemporaryStore;
  let stub: StubMetadataProvider;
  let provider: RateLimitMetadataProviderDecorator;

  beforeEach(() => {
    timer = new FakeTimer(400);
    store = new FakeTemporaryStore(timer);
    stub = new StubMetadataProvider(timer);
    provider = new RateLimitMetadataProviderDecorator('stub', stub, store, timer);
  });

  beforeEach(() => {
    stub.match = IT;
  });

  test('asks at most once a second, making the rest wait for their turn', async () => {
    const matches = await Promise.all([
      provider.findByIsbn(KNOWN),
      provider.searchByTitle(SEARCH),
      provider.findByIsbn(KNOWN),
    ]);

    assert.deepEqual(matches, [IT, [IT], IT]);
    assert.deepEqual(stub.requestedAt, [400, 1_000, 2_000]);
  });

  test('turns away those who would wait too long', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 6 }, () => provider.findByIsbn(KNOWN)),
    );
    const rejected = results.filter(result => result.status === 'rejected');

    assert.equal(rejected.length, 2);
    assert.ok(rejected.every(({ reason }) => reason instanceof MetadataProviderBusyException));
    assert.deepEqual(stub.requestedAt, [400, 1_000, 2_000, 3_000]);
  });

  test('shares the limit among several instances of the API', async () => {
    const other = new RateLimitMetadataProviderDecorator('stub', stub, store, timer);

    await Promise.all([provider.findByIsbn(KNOWN), other.findByIsbn(KNOWN)]);

    assert.deepEqual(stub.requestedAt, [400, 1_000]);
  });
});
