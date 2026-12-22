import assert from 'node:assert/strict';
import { test } from 'node:test';

import { UserId } from '@owned/shared-kernel';

import { Avatar } from '../value-objects/avatar.value-object';
import { ReaderProfile } from './reader-profile.aggregate';

const USER = UserId.fromString(userIdOf(1));

test('a reader starts with a private profile and the avatar of their own', () => {
  const profile = ReaderProfile.byDefault(USER);

  assert.equal(profile.isPublic, false);
  assert.deepEqual(profile.avatar.toPrimitives(), Avatar.byDefault(USER).toPrimitives());
});

test('a reader can show their profile, hide it again and change their avatar', () => {
  const avatar = Avatar.create('lorelei', 'abc');
  const shown = ReaderProfile.byDefault(USER).shown().withAvatar(avatar);

  assert.equal(shown.isPublic, true);
  assert.deepEqual(shown.avatar.toPrimitives(), { style: 'lorelei', seed: 'abc' });
  assert.equal(shown.hidden().isPublic, false);
  assert.deepEqual(shown.hidden().avatar.toPrimitives(), avatar.toPrimitives());
});

function userIdOf(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}
