import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { beforeEach, describe, test } from 'node:test';

import { UserId } from '@owned/shared-kernel';

import { SharedWishListNotFoundException } from '../exceptions/shared-wish-list-not-found.exception';
import { GetSharedWishListQuery } from '../queries/get-shared-wish-list.query';
import { GetWishListShareQuery } from '../queries/get-wish-list-share.query';
import { InMemoryShelfReader, InMemoryWishListShares } from '../test-support/fakes';
import { ShareWishListUseCase } from './share-wish-list.use-case';
import { StopSharingWishListUseCase } from './stop-sharing-wish-list.use-case';

const reader = UserId.generate().toPrimitives();
const friend = UserId.generate().toPrimitives();
const addedAt = new Date('2026-12-22T10:00:00Z');
const dune = { id: 'dune', title: 'Dune', authors: ['Frank Herbert'], isManual: false };

describe('A shared wish list', () => {
  let shares: InMemoryWishListShares;
  let shelves: InMemoryShelfReader;
  let share: ShareWishListUseCase;
  let stopSharing: StopSharingWishListUseCase;
  let getShare: GetWishListShareQuery;
  let getSharedList: GetSharedWishListQuery;

  beforeEach(() => {
    shares = new InMemoryWishListShares(
      new Map([
        [reader, 'Ana'],
        [friend, 'Luis'],
      ]),
    );
    shelves = new InMemoryShelfReader();
    share = new ShareWishListUseCase(shares, randomBytes);
    stopSharing = new StopSharingWishListUseCase(shares);
    getShare = new GetWishListShareQuery(shares);
    getSharedList = new GetSharedWishListQuery(shares, shelves);

    shelves.wanted.set(reader, [
      {
        id: 'any-edition',
        addedAt,
        isbn: undefined,
        label: undefined,
        book: dune,
        edition: undefined,
      },
      {
        id: 'pending',
        addedAt,
        isbn: '9788497596671',
        label: undefined,
        book: undefined,
        edition: undefined,
      },
      {
        id: 'paperback',
        addedAt,
        isbn: '9788466356961',
        label: undefined,
        book: { ...dune, id: 'it', title: 'It', authors: ['Stephen King'] },
        edition: {
          title: 'It',
          publisher: 'Debolsillo',
          publishedYear: 2019,
          coverUrl: 'https://c',
        },
      },
    ]);
  });

  test('is not shared until its owner shares it', async () => {
    assert.deepEqual(await getShare.execute({ userId: reader }), { token: undefined });
  });

  test('shows the wishes of its owner to whoever has the link, without any id', async () => {
    const { token } = await share.execute({ userId: reader });

    assert.ok(token);
    assert.deepEqual(await getShare.execute({ userId: reader }), { token });
    assert.deepEqual(await getSharedList.execute({ token }), {
      ownerName: 'Ana',
      wishes: [
        {
          title: 'Dune',
          originalTitle: undefined,
          authors: ['Frank Herbert'],
          coverUrl: undefined,
          editions: [{ isbn: undefined, publisher: undefined, publishedYear: undefined }],
        },
        {
          title: undefined,
          originalTitle: undefined,
          authors: [],
          coverUrl: undefined,
          editions: [{ isbn: '9788497596671', publisher: undefined, publishedYear: undefined }],
        },
        {
          title: 'It',
          originalTitle: undefined,
          authors: ['Stephen King'],
          coverUrl: 'https://c',
          editions: [{ isbn: '9788466356961', publisher: 'Debolsillo', publishedYear: 2019 }],
        },
      ],
    });
  });

  test('gives each reader a link of their own', async () => {
    const { token: own } = await share.execute({ userId: reader });
    const { token: friends } = await share.execute({ userId: friend });

    assert.notEqual(own, friends);
    assert.equal((await getSharedList.execute({ token: friends ?? '' })).ownerName, 'Luis');
    assert.deepEqual((await getSharedList.execute({ token: friends ?? '' })).wishes, []);
  });

  test('stops working when it gets a new link', async () => {
    const { token: old } = await share.execute({ userId: reader });
    const { token: renewed } = await share.execute({ userId: reader });

    assert.notEqual(old, renewed);
    await assert.rejects(
      getSharedList.execute({ token: old ?? '' }),
      SharedWishListNotFoundException,
    );
    assert.equal((await getSharedList.execute({ token: renewed ?? '' })).ownerName, 'Ana');
  });

  test('stops working at once when it is no longer shared', async () => {
    const { token } = await share.execute({ userId: reader });

    await stopSharing.execute({ userId: reader });
    await stopSharing.execute({ userId: reader });

    assert.deepEqual(await getShare.execute({ userId: reader }), { token: undefined });
    await assert.rejects(
      getSharedList.execute({ token: token ?? '' }),
      SharedWishListNotFoundException,
    );
  });

  test('is not found from links that were never given', async () => {
    await share.execute({ userId: reader });

    for (const token of ['', 'nope', 'A'.repeat(22), '../../owned-books', reader]) {
      await assert.rejects(
        getSharedList.execute({ token }),
        SharedWishListNotFoundException,
        token,
      );
    }
  });
});
