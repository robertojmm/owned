import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import { type Kysely, sql } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';

import { callAuth, startTestApp } from './test-support/test-app.js';

describe('Auth API', () => {
  let app: NestApplication;
  let db: Kysely<Database>;
  let url: string;

  function signUp(username: string, ip: string, password = 'Password1234!') {
    return callAuth(
      url,
      'sign-up/email',
      { username, name: username, password },
      { 'x-real-ip': ip },
    );
  }

  before(async () => {
    ({ app, db, url } = await startTestApp());
  });

  after(() => app?.close());

  test('signs up with a username and signs in with it', async () => {
    const signedUp = await signUp('Reader_One', '10.0.0.1');
    assert.equal(signedUp.status, 200, await signedUp.text());

    const signedIn = await callAuth(url, 'sign-in/username', {
      username: 'reader_one',
      password: 'Password1234!',
    });
    const body: UnknownAny = await signedIn.json();
    assert.equal(signedIn.status, 200, JSON.stringify(body));
    assert.equal(body.user.displayUsername, 'Reader_One');
  });

  test('does not keep any email, even when given one', async () => {
    const response = await callAuth(
      url,
      'sign-up/email',
      {
        username: 'private',
        name: 'private',
        email: 'private@owned.com',
        password: 'Password1234!',
      },
      { 'x-real-ip': '10.0.0.8' },
    );
    assert.equal(response.status, 200, await response.text());

    const user = await db
      .selectFrom('user')
      .select('email')
      .where('username', '=', 'private')
      .executeTakeFirstOrThrow();
    assert.match(user.email, /@no-email\.invalid$/);
  });

  test('keeps neither the IP nor the browser of sessions', async () => {
    assert.equal((await signUp('discreet', '10.0.0.9')).status, 200);

    const { rows } = await sql`
      select "session"."ip_address", "session"."user_agent" from "session"
      join "user" on "user"."id" = "session"."user_id"
      where "user"."username" = 'discreet'
    `.execute(db);
    assert.deepEqual(rows, [{ ipAddress: null, userAgent: null }]);
  });

  test('rejects a username that is already taken, whatever its case', async () => {
    assert.equal((await signUp('taken', '10.0.0.2')).status, 200);

    const response = await signUp('TAKEN', '10.0.0.2');

    assert.equal(response.status, 400);
    assert.equal(((await response.json()) as UnknownAny).code, 'USERNAME_IS_ALREADY_TAKEN');
  });

  test('rejects usernames with other characters than letters, digits and underscores', async () => {
    const response = await signUp('dotted.name', '10.0.0.7');

    assert.equal(response.status, 400);
    assert.equal(((await response.json()) as UnknownAny).code, 'INVALID_USERNAME');
  });

  test('rejects a wrong password', async () => {
    assert.equal((await signUp('careful', '10.0.0.3')).status, 200);

    const response = await callAuth(url, 'sign-in/username', {
      username: 'careful',
      password: 'Wrong1234!',
    });

    assert.equal(response.status, 401);
  });

  test('allows five sign-ups a day from the same network', async () => {
    for (let index = 0; index < 5; index++) {
      const response = await signUp(`bot_${index}`, '10.0.0.4');
      assert.equal(response.status, 200, await response.text());
    }

    const response = await signUp('bot_5', '10.0.0.4');

    assert.equal(response.status, 429);
    assert.equal(((await response.json()) as UnknownAny).code, 'TOO_MANY_SIGN_UPS');
    assert.equal((await signUp('neighbour', '10.0.0.5')).status, 200);
  });

  test('does not count failed sign-ups', async () => {
    for (let index = 0; index < 5; index++) {
      assert.equal((await signUp(`weak_${index}`, '10.0.0.6', 'short')).status, 400);
    }

    assert.equal((await signUp('strong', '10.0.0.6')).status, 200);
  });
});
