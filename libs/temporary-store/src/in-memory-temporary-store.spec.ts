import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setTimeout } from 'node:timers/promises';

import { InMemoryTemporaryStore } from './in-memory-temporary-store';

describe('InMemoryTemporaryStore', () => {
  test('keeps values until they are deleted', async () => {
    const store = new InMemoryTemporaryStore();

    await store.set('a', { value: 1 }, 60);
    assert.deepEqual(await store.get('a'), { value: 1 });

    await store.delete('a');
    assert.equal(await store.get('a'), undefined);
  });

  test('keeps values apart from the objects they come from', async () => {
    const store = new InMemoryTemporaryStore();
    const object = { value: 1 };

    await store.set('a', object, 60);
    object.value = 2;

    assert.deepEqual(await store.get('a'), { value: 1 });
  });

  test('forgets expired values', async () => {
    const store = new InMemoryTemporaryStore();

    await store.set('a', 1, 0.02);
    await setTimeout(60);

    assert.equal(await store.get('a'), undefined);
  });

  test('renews the expiration of a value set again', async () => {
    const store = new InMemoryTemporaryStore();

    await store.set('a', 1, 0.02);
    await store.set('a', 2, 60);
    await setTimeout(60);

    assert.equal(await store.get('a'), 2);
  });

  test('counts until the counter expires, which adding does not delay', async () => {
    const store = new InMemoryTemporaryStore();

    assert.equal(await store.increment('a', 0.3), 1);
    await setTimeout(100);
    assert.equal(await store.increment('a', 0.3), 2);
    // Had adding delayed it, the counter would last until 400 ms.
    await setTimeout(250);

    assert.equal(await store.increment('a', 0.3), 1);
  });

  test('keeps lists, giving back their last values in order', async () => {
    const store = new InMemoryTemporaryStore();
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
    await store.popFromList('a');
    assert.deepEqual(await store.lastOfList('a', 5), []);
  });

  test('makes lists expire afresh with each value added, but not when taking one away', async () => {
    const store = new InMemoryTemporaryStore();

    await store.pushToList('a', 1, 1);
    await setTimeout(400);
    await store.pushToList('a', 2, 1);
    // Past when the first value would have made it expire.
    await setTimeout(800);
    assert.deepEqual(await store.lastOfList('a', 5), [1, 2]);

    await store.popFromList('a');
    await setTimeout(400);

    assert.deepEqual(await store.lastOfList('a', 5), []);
  });

  test('makes room by forgetting the value unused for the longest', async () => {
    const store = new InMemoryTemporaryStore(2);

    await store.set('a', 1, 60);
    await store.set('b', 2, 60);
    await store.get('a');
    await store.set('c', 3, 60);

    assert.equal(await store.get('a'), 1);
    assert.equal(await store.get('b'), undefined);
    assert.equal(await store.get('c'), 3);
  });
});
