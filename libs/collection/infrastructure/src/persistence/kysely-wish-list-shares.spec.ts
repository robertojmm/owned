import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Kysely } from 'kysely';

import { SHARE_TOKEN_LENGTH, ShareToken } from '@owned/collection-domain';
import type { Database } from '@owned/database';
import { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import { UserId } from '@owned/shared-kernel';

import { createDatabase } from '../test-support/database';
import { KyselyWishListShares } from './kysely-wish-list-shares';

const generate = () => ShareToken.fromRandomBytes(randomBytes(SHARE_TOKEN_LENGTH));
const reader = UserId.generate();
const stranger = UserId.generate();

describe('The shared wish lists in the database', () => {
  let db: Kysely<Database>;
  let shares: KyselyWishListShares;

  before(async () => {
    db = await createDatabase();
    shares = new KyselyWishListShares(new KyselyUnitOfWork(db));
  });

  beforeEach(async () => {
    await db.deleteFrom('user').execute();

    for (const [user, username, displayUsername] of [
      [reader, 'ana', 'Ana'],
      [stranger, 'luis', undefined],
    ] as const) {
      const id = user.toPrimitives();

      await db
        .insertInto('user')
        .values({
          id,
          name: `name of ${username}`,
          username,
          displayUsername,
          email: `${id}@no-email.invalid`,
          emailVerified: false,
          role: 'reader',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
    }
  });

  after(() => db?.destroy());

  test('finds the owner of a link by it, named as they typed it', async () => {
    const own = generate();
    const strangers = generate();

    await shares.save(reader, own);
    await shares.save(stranger, strangers);

    const owner = await shares.findOwner(own);
    assert.ok(owner?.userId.isEqualTo(reader));
    assert.equal(owner?.name, 'Ana');
    assert.equal((await shares.findOwner(strangers))?.name, 'luis');
    assert.ok((await shares.findToken(reader))?.isEqualTo(own));
  });

  test('keeps one link for each reader, the newest', async () => {
    const old = generate();
    const renewed = generate();

    await shares.save(reader, old);
    await shares.save(reader, renewed);

    assert.equal(await shares.findOwner(old), undefined);
    assert.ok((await shares.findToken(reader))?.isEqualTo(renewed));
    assert.equal((await db.selectFrom('wishListShare').selectAll().execute()).length, 1);
  });

  test('forgets the link when it is no longer shared', async () => {
    const token = generate();

    await shares.save(reader, token);
    await shares.remove(reader);
    await shares.remove(reader);

    assert.equal(await shares.findToken(reader), undefined);
    assert.equal(await shares.findOwner(token), undefined);
  });

  test('forgets the link of a deleted account', async () => {
    await shares.save(reader, generate());
    await db.deleteFrom('user').where('id', '=', reader.toPrimitives()).execute();

    assert.equal((await db.selectFrom('wishListShare').selectAll().execute()).length, 0);
  });

  test('does not show the list of a banned reader', async () => {
    const token = generate();

    await shares.save(reader, token);
    await db
      .updateTable('user')
      .set({ banned: true, updatedAt: new Date() })
      .where('id', '=', reader.toPrimitives())
      .execute();

    assert.equal(await shares.findOwner(token), undefined);
  });
});
