import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { readRememberedUser, rememberUser } from './remembered-user';

const stored = new Map<string, string>();
const storage = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => void stored.set(key, value),
  removeItem: (key: string) => void stored.delete(key),
};
const user = {
  id: '1',
  name: 'reader',
  username: 'reader',
  displayUsername: 'Reader',
  role: 'admin',
  createdAt: '2026-12-16T10:00:00.000Z',
};
const signedIn = { data: { user }, error: null, isPending: false };

beforeEach(() => {
  stored.clear();
  rememberUser(storage, signedIn);
});

test('remembers who is signed in, and nothing that gives access', () => {
  stored.clear();
  rememberUser(storage, {
    ...signedIn,
    data: Object.assign({ user: { ...user, email: 'a@b.c' } }, { session: { token: 'secret' } }),
  });

  assert.deepEqual(readRememberedUser(storage), user);
  assert.doesNotMatch([...stored.values()].join(), /secret|a@b\.c/);
});

test('keeps the user while the session is being asked for or cannot be reached', () => {
  rememberUser(storage, { data: null, error: null, isPending: true });
  rememberUser(storage, { data: null, error: {}, isPending: false });
  rememberUser(storage, { data: null, error: { status: 503 }, isPending: false });

  assert.deepEqual(readRememberedUser(storage), user);
});

test('forgets the user once the session is over', () => {
  for (const error of [null, { status: 401 }]) {
    rememberUser(storage, signedIn);
    rememberUser(storage, { data: null, error, isPending: false });

    assert.equal(readRememberedUser(storage), null);
  }
});

test('ignores what it cannot read', () => {
  for (const text of ['{', '1', '{"id":1}']) {
    stored.set('owned:user', text);

    assert.equal(readRememberedUser(storage), null);
  }
});
