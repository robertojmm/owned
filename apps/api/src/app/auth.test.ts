import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import { callAuth, invite, signUpWithInvitation, startTestApp } from './test-support/test-app.js';

describe('Auth API', () => {
  let app: NestApplication;
  let db: Kysely<Database>;
  let url: string;

  async function signUp(username: string, ip: string, password = 'Password1234!') {
    return signUpWithInvitation(url, { code: await invite(url), username, password }, ip);
  }

  before(async () => {
    ({ app, db, url } = await startTestApp());
  });

  after(() => app?.close());

  test('signs up with a username and signs in with it', async () => {
    const signedUp = await signUp('Reader_One', '10.0.0.1');
    assert.equal(signedUp.status, 201, await signedUp.text());

    const signedIn = await callAuth(url, 'sign-in/username', {
      username: 'reader_one',
      password: 'Password1234!',
    });
    const body: UnknownAny = await signedIn.json();
    assert.equal(signedIn.status, 200, JSON.stringify(body));
    assert.equal(body.user.displayUsername, 'Reader_One');
  });

  test('nobody can sign up through the public endpoint of Better Auth', async () => {
    const response = await callAuth(
      url,
      'sign-up/email',
      { username: 'sneaky', name: 'sneaky', email: 'a@b.c', password: 'Password1234!' },
      { 'x-real-ip': '10.0.0.10' },
    );

    assert.equal(response.status, 404);
    assert.equal(
      await db.selectFrom('user').select('id').where('username', '=', 'sneaky').executeTakeFirst(),
      undefined,
    );
  });

  test('does not keep any email', async () => {
    assert.equal((await signUp('private', '10.0.0.8')).status, 201);

    const user = await db
      .selectFrom('user')
      .select('email')
      .where('username', '=', 'private')
      .executeTakeFirstOrThrow();
    assert.match(user.email, /@no-email\.invalid$/);
  });

  test('keeps neither the IP nor the browser of sessions', async () => {
    assert.equal((await signUp('discreet', '10.0.0.9')).status, 201);

    const { rows } = await sql`
      select "session"."ip_address", "session"."user_agent" from "session"
      join "user" on "user"."id" = "session"."user_id"
      where "user"."username" = 'discreet'
    `.execute(db);
    assert.deepEqual(rows, [{ ipAddress: null, userAgent: null }]);
  });

  test('rejects a username that is already taken, whatever its case', async () => {
    assert.equal((await signUp('taken', '10.0.0.2')).status, 201);

    const response = await signUp('TAKEN', '10.0.0.2');

    assert.equal(response.status, 409);
    assert.equal(((await response.json()) as UnknownAny).error, 'UsernameTakenException');
  });

  test('rejects usernames with other characters than letters, digits and underscores', async () => {
    const response = await signUp('dotted.name', '10.0.0.7');

    assert.equal(response.status, 422);
    assert.equal(((await response.json()) as UnknownAny).error, 'InvalidUsernameException');
  });

  test('rejects a wrong password', async () => {
    assert.equal((await signUp('careful', '10.0.0.3')).status, 201);

    const response = await callAuth(url, 'sign-in/username', {
      username: 'careful',
      password: 'Wrong1234!',
    });

    assert.equal(response.status, 401);
  });

  test('allows five sign-ups a day from the same network', async () => {
    for (let index = 0; index < 5; index++) {
      const response = await signUp(`bot_${index}`, '10.0.0.4');
      assert.equal(response.status, 201, await response.text());
    }

    const response = await signUp('bot_5', '10.0.0.4');

    assert.equal(response.status, 429);
    assert.equal(((await response.json()) as UnknownAny).error, 'TooManySignUpsException');
    assert.equal((await signUp('neighbour', '10.0.0.5')).status, 201);
  });

  test('does not count failed sign-ups', async () => {
    for (let index = 0; index < 5; index++) {
      assert.equal((await signUp(`weak_${index}`, '10.0.0.6', 'short')).status, 422);
    }

    assert.equal((await signUp('strong', '10.0.0.6')).status, 201);
  });
});
