import assert from 'node:assert/strict';
import { test } from 'node:test';

import { newSeed } from './new-seed';
import { forgetProfile, readRememberedProfile, rememberProfile } from './remembered-profile';

const USER = 'user-1';

function memoryStorage() {
  const items = new Map<string, string>();

  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

test('remembers the profile of each reader on the device, until it is forgotten', () => {
  const storage = memoryStorage();
  const profile = { avatar: { style: 'lorelei', seed: 'abc' }, isPublic: true } as const;

  rememberProfile(storage, USER, profile);

  assert.deepEqual(readRememberedProfile(storage, USER), profile);
  assert.equal(readRememberedProfile(storage, 'user-2'), undefined);

  forgetProfile(storage, USER);

  assert.equal(readRememberedProfile(storage, USER), undefined);
});

test('ignores whatever it could not draw', () => {
  const storage = memoryStorage();

  for (const value of [
    'not json',
    '{}',
    JSON.stringify({ avatar: { style: 'bottts', seed: 'abc' }, isPublic: false }),
    JSON.stringify({ avatar: { style: 'lorelei', seed: '<svg>' }, isPublic: false }),
    JSON.stringify({ avatar: { style: 'lorelei', seed: 'abc' } }),
  ]) {
    storage.items.set(`owned:profile:${USER}`, value);
    assert.equal(readRememberedProfile(storage, USER), undefined, value);
  }
});

test('a new seed is short and always one that can be drawn', () => {
  const seeds = Array.from({ length: 100 }, () => newSeed());

  assert.ok(seeds.every(seed => /^[a-z0-9]{10}$/.test(seed)));
  assert.equal(new Set(seeds).size, seeds.length);
  assert.equal(
    newSeed(() => 0),
    '0000000000',
  );
  assert.equal(
    newSeed(() => 0.999),
    'zzzzzzzzzz',
  );
});
