import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { Logger } from '@nestjs/common';

import { RedisTemporaryStore } from './redis-temporary-store';
import { startFakeRedis } from './test-support/fake-redis';

Logger.overrideLogger(false);

describe('RedisTemporaryStore', { timeout: 10_000 }, () => {
  let redis: Awaited<ReturnType<typeof startFakeRedis>>;
  let store: RedisTemporaryStore;

  beforeEach(async () => {
    redis = await startFakeRedis();
    store = new RedisTemporaryStore(redis.url);
  });

  afterEach(() => {
    store.onModuleDestroy();
    redis.stop();
  });

  test('keeps values until they are deleted', async () => {
    assert.equal(await store.get('a'), undefined);

    await store.set('a', { value: 1 }, 60);
    assert.deepEqual(await store.get('a'), { value: 1 });

    await store.delete('a');
    assert.equal(await store.get('a'), undefined);
  });

  test('makes values expire', async () => {
    await store.set('a', 1, 60);

    assert.deepEqual(redis.commands.at(-1), ['SET', 'a', '1', 'EX', '60']);
  });

  test('counts, making the counter expire only from when it is created', async () => {
    assert.equal(await store.increment('a', 60), 1);
    assert.equal(await store.increment('a', 60), 2);

    assert.deepEqual(
      redis.commands.filter(([name]) => name === 'EXPIRE'),
      [
        ['EXPIRE', 'a', '60', 'NX'],
        ['EXPIRE', 'a', '60', 'NX'],
      ],
    );
  });

  test('keeps lists, giving back their last values in order', async () => {
    assert.deepEqual(await store.lastOfList('a', 2), []);

    for (const value of [{ value: 1 }, { value: 2 }, { value: 3 }]) {
      await store.pushToList('a', value, 60);
    }

    assert.deepEqual(await store.lastOfList('a', 2), [{ value: 2 }, { value: 3 }]);
    assert.deepEqual(await store.lastOfList('a', 5), [{ value: 1 }, { value: 2 }, { value: 3 }]);
    assert.deepEqual(await store.lastOfList('a', 0), []);

    await store.popFromList('a');
    assert.deepEqual(await store.lastOfList('a', 5), [{ value: 1 }, { value: 2 }]);

    await store.delete('a');
    assert.deepEqual(await store.lastOfList('a', 5), []);
    await store.popFromList('a');
  });

  test('makes lists expire afresh with each value added', async () => {
    await store.pushToList('a', 1, 60);

    assert.deepEqual(redis.commands.slice(-3), [
      ['RPUSH', 'a', '1'],
      ['EXPIRE', 'a', '60'],
      ['EXEC'],
    ]);
  });

  test('connects once for simultaneous commands', async () => {
    await Promise.all([store.set('a', 1, 60), store.set('b', 2, 60)]);

    assert.deepEqual(await Promise.all([store.get('a'), store.get('b')]), [1, 2]);
  });

  test('connects again after losing the connection', async () => {
    await store.set('a', 1, 60);
    redis.dropConnections();
    await setTimeout(50);

    assert.equal(await store.get('a'), 1);
  });

  test('fails instead of hanging when Redis is down, even once and again', async () => {
    redis.stop();

    await assert.rejects(store.get('a'));
    await assert.rejects(store.get('a'));
  });
});
