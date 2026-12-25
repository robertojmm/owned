import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import {
  type FoundSummary,
  MetadataProviderBusyException,
  MetadataProviderUnavailableException,
  SummaryProvider,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';

import { FakeTemporaryStore, FakeTimer } from '../test-support/decorators';
import { CircuitBreakerSummaryProviderDecorator } from './circuit-breaker.summary-provider-decorator';
import { RateLimitSummaryProviderDecorator } from './rate-limit.summary-provider-decorator';

const DUNE = {
  source: { provider: 'open-library', bookId: 'OL893414W' },
  title: 'Dune',
  authors: ['Frank Herbert'],
};
const SUMMARY = {
  language: 'es',
  text: 'Dune es una novela.',
  url: 'https://es.wikipedia.org/wiki/Dune',
};

class StubSummaryProvider extends SummaryProvider {
  calls = 0;
  error: Nullish<Error>;

  async findSummaries(): Promise<FoundSummary[]> {
    this.calls++;

    if (this.error) {
      throw this.error;
    }

    return [SUMMARY];
  }
}

describe('Summary provider decorators', () => {
  let timer: FakeTimer;
  let store: FakeTemporaryStore;
  let stub: StubSummaryProvider;

  beforeEach(() => {
    timer = new FakeTimer(400);
    store = new FakeTemporaryStore(timer);
    stub = new StubSummaryProvider();
  });

  test('stops asking for a while after five failures in a row', async () => {
    const provider = new CircuitBreakerSummaryProviderDecorator('wikipedia', stub, store);
    stub.error = new MetadataProviderUnavailableException('wikipedia', new Error('down'));

    for (let count = 0; count < 5; count++) {
      await assert.rejects(provider.findSummaries(DUNE), MetadataProviderUnavailableException);
    }
    stub.error = undefined;

    await assert.rejects(provider.findSummaries(DUNE), MetadataProviderUnavailableException);
    assert.equal(stub.calls, 5);

    timer.advance(31);
    assert.deepEqual(await provider.findSummaries(DUNE), [SUMMARY]);
  });

  test('asks once a second, and gives up when the wait is too long', async () => {
    const provider = new RateLimitSummaryProviderDecorator('wikipedia', stub, store, timer);

    await provider.findSummaries(DUNE);
    await provider.findSummaries(DUNE);
    assert.equal(timer.now(), 1_000);

    await store.increment('catalog:wikipedia:turn:2', 10);
    await store.increment('catalog:wikipedia:turn:3', 10);
    await store.increment('catalog:wikipedia:turn:4', 10);
    await assert.rejects(provider.findSummaries(DUNE), MetadataProviderBusyException);
  });
});
