import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { Avatar, ReaderProfile } from '@owned/reading-domain';
import { UserId } from '@owned/shared-kernel';

import { ReaderNotFoundException } from '../exceptions/reader-not-found.exception';
import { InMemoryPublicProfileReader, InMemoryReaderProfiles } from '../test-support/fakes';
import { GetPublicProfileQuery } from './get-public-profile.query';

const owner = UserId.generate();
const viewer = UserId.generate().toPrimitives();
const memberSince = new Date('2026-03-01T10:00:00Z');
const books = {
  ownedCount: 12,
  readCount: 1,
  reading: [],
  read: [
    {
      bookId: 'b1',
      title: 'Dune',
      authors: ['Frank Herbert'],
      coverUrl: undefined,
      rating: 5,
      review: { text: 'Una joya.', hasSpoilers: false },
    },
  ],
};

let readers: InMemoryPublicProfileReader;
let profiles: InMemoryReaderProfiles;
let query: GetPublicProfileQuery;

beforeEach(() => {
  readers = new InMemoryPublicProfileReader();
  profiles = new InMemoryReaderProfiles();
  query = new GetPublicProfileQuery(readers, profiles);
  readers.readers.push({ userId: owner, username: 'anareads', name: 'AnaReads', memberSince });
  readers.books.set(owner.toPrimitives(), books);
});

test('shows a public profile to any other reader, whatever the case of the username', async () => {
  const avatar = Avatar.create('lorelei', 'abc');
  await profiles.save(ReaderProfile.byDefault(owner).withAvatar(avatar).shown());

  assert.deepEqual(await query.execute({ viewerId: viewer, username: 'AnaReads' }), {
    username: 'anareads',
    name: 'AnaReads',
    avatar: { style: 'lorelei', seed: 'abc' },
    memberSince,
    isPublic: true,
    isOwn: false,
    ...books,
    affinity: undefined,
  });
});

test('hides a private profile from everybody but its owner', async () => {
  await assert.rejects(
    query.execute({ viewerId: viewer, username: 'anareads' }),
    ReaderNotFoundException,
  );

  const own = await query.execute({ viewerId: owner.toPrimitives(), username: 'anareads' });

  assert.equal(own.isOwn, true);
  assert.equal(own.isPublic, false);
  assert.deepEqual(own.avatar, Avatar.byDefault(owner).toPrimitives());
});

test('a hidden profile answers like a reader who does not exist', async () => {
  await profiles.save(ReaderProfile.byDefault(owner).shown().hidden());

  await assert.rejects(
    query.execute({ viewerId: viewer, username: 'anareads' }),
    ReaderNotFoundException,
  );
  await assert.rejects(
    query.execute({ viewerId: viewer, username: 'nobody' }),
    ReaderNotFoundException,
  );
});

test('tells another reader how much their ratings agree, from three books in common', async () => {
  await profiles.save(ReaderProfile.byDefault(owner).shown());
  const book = (title: string) => ({ bookId: title.toLowerCase(), title });
  readers.sharedRatings.push(
    { book: book('Dune'), theirs: 5, mine: 5 },
    { book: book('Emma'), theirs: 4, mine: 4 },
  );

  assert.equal(
    (await query.execute({ viewerId: viewer, username: 'anareads' })).affinity,
    undefined,
  );

  readers.sharedRatings.push({ book: book('Ulysses'), theirs: 5, mine: 1 });

  assert.deepEqual((await query.execute({ viewerId: viewer, username: 'anareads' })).affinity, {
    percent: 67,
    commonCount: 3,
    agreed: [
      { bookId: 'dune', title: 'Dune', theirs: 5, mine: 5 },
      { bookId: 'emma', title: 'Emma', theirs: 4, mine: 4 },
    ],
    disagreed: [{ bookId: 'ulysses', title: 'Ulysses', theirs: 5, mine: 1 }],
  });
  assert.equal(
    (await query.execute({ viewerId: owner.toPrimitives(), username: 'anareads' })).affinity,
    undefined,
  );
});
