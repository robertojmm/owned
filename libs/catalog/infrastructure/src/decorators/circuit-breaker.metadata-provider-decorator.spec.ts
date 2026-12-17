import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import {
  MetadataProviderBusyException,
  MetadataProviderUnavailableException,
} from '@owned/catalog-application';

import {
  FakeTemporaryStore,
  FakeTimer,
  IT,
  KNOWN,
  SEARCH,
  StubMetadataProvider,
} from '../test-support/decorators';
import { CircuitBreakerMetadataProviderDecorator } from './circuit-breaker.metadata-provider-decorator';

describe('CircuitBreakerMetadataProviderDecorator', () => {
  let timer: FakeTimer;
  let store: FakeTemporaryStore;
  let stub: StubMetadataProvider;
  let provider: CircuitBreakerMetadataProviderDecorator;

  beforeEach(() => {
    timer = new FakeTimer(400);
    store = new FakeTemporaryStore(timer);
    stub = new StubMetadataProvider(timer);
    provider = new CircuitBreakerMetadataProviderDecorator('stub', stub, store);
  });

  async function fail(
    times: number,
    ask: () => Promise<unknown> = () => provider.findByIsbn(KNOWN),
  ) {
    stub.error = new MetadataProviderUnavailableException('stub', new Error('down'));

    for (let count = 0; count < times; count++) {
      await assert.rejects(ask(), MetadataProviderUnavailableException);
    }
  }

  function recover() {
    stub.error = undefined;
    stub.match = IT;
  }

  test('stops asking for half a minute after five failures in a row', async () => {
    await fail(5);
    recover();

    await assert.rejects(provider.findByIsbn(KNOWN), MetadataProviderUnavailableException);
    assert.equal(stub.requestedAt.length, 5);

    timer.advance(30);
    assert.deepEqual(await provider.findByIsbn(KNOWN), IT);
  });

  test('stops again at once when it is still down afterwards', async () => {
    await fail(5);
    timer.advance(30);
    await fail(1);

    await assert.rejects(provider.findByIsbn(KNOWN), MetadataProviderUnavailableException);
    assert.equal(stub.requestedAt.length, 6);
  });

  test('starts counting again when it answers in between', async () => {
    await fail(4);
    recover();
    await provider.findByIsbn(KNOWN);
    await fail(4);
    recover();

    assert.deepEqual(await provider.findByIsbn(KNOWN), IT);
  });

  test('does not let failing searches get in the way of scans', async () => {
    await fail(5, () => provider.searchByTitle(SEARCH));
    recover();

    await assert.rejects(provider.searchByTitle(SEARCH), MetadataProviderUnavailableException);
    assert.deepEqual(await provider.findByIsbn(KNOWN), IT);
  });

  test('does not take being busy for being down', async () => {
    stub.error = new MetadataProviderBusyException('stub');
    for (let count = 0; count < 5; count++) {
      await assert.rejects(provider.findByIsbn(KNOWN), MetadataProviderBusyException);
    }
    recover();

    assert.deepEqual(await provider.findByIsbn(KNOWN), IT);
  });
});
