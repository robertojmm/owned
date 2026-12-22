import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Avatar, InvalidAvatarException } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { GetReaderProfileQuery } from '../queries/get-reader-profile.query';
import { InMemoryReaderProfiles } from '../test-support/fakes';
import { ChangeReaderProfileUseCase } from './change-reader-profile.use-case';

test('a reader who never changed anything has a private profile with their own avatar', async () => {
  const userId = UserId.generate();
  const profile = await new GetReaderProfileQuery(new InMemoryReaderProfiles()).execute({
    userId: userId.toPrimitives(),
  });

  assert.deepEqual(profile, {
    avatar: Avatar.byDefault(userId).toPrimitives(),
    isPublic: false,
  });
});

test('a reader can change their avatar and show their profile', async () => {
  const profiles = new InMemoryReaderProfiles();
  const userId = UserId.generate().toPrimitives();
  const change = new ChangeReaderProfileUseCase(profiles);

  const changed = await change.execute({
    userId,
    avatar: { style: 'lorelei', seed: 'abc' },
    isPublic: true,
  });

  assert.deepEqual(changed, { avatar: { style: 'lorelei', seed: 'abc' }, isPublic: true });
  assert.deepEqual(await new GetReaderProfileQuery(profiles).execute({ userId }), changed);
});

test('an unknown avatar style changes nothing', async () => {
  const profiles = new InMemoryReaderProfiles();

  await assert.rejects(
    new ChangeReaderProfileUseCase(profiles).execute({
      userId: UserId.generate().toPrimitives(),
      avatar: { style: 'bottts', seed: 'abc' },
      isPublic: true,
    }),
    InvalidAvatarException,
  );
  assert.equal(profiles.saved.size, 0);
});
