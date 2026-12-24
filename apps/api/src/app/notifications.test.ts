import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import type { NestApplication } from '@nestjs/core';
import type { Kysely } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';
import type { Database } from '@owned/database';
import {
  type PushMessage,
  type PushOutcome,
  PushSender,
  type PushSubscription,
} from '@owned/notifications-application';
import { NotificationsResponseSchema } from '@owned/notifications-infrastructure';

import { FakeJobQueue } from './test-support/fake-job-queue.js';
import {
  CRON_SECRET,
  callAuth,
  readCookie,
  signUp,
  startTestApp,
} from './test-support/test-app.js';

const PASSWORD = 'Password1234!';
const DUNE = { isbn: '9788497596671', bookId: 'OL893415W', title: 'Dune' };

class FakePushSender extends PushSender {
  readonly sent: { endpoint: string; message: PushMessage }[] = [];
  readonly gone = new Set<string>();

  get publicKey(): string | undefined {
    return 'BPublicKey';
  }

  async send(subscription: PushSubscription, message: PushMessage): Promise<PushOutcome> {
    if (this.gone.has(subscription.endpoint)) {
      return 'gone';
    }
    this.sent.push({ endpoint: subscription.endpoint, message });

    return 'sent';
  }
}

describe('Notifications', () => {
  const jobs = new FakeJobQueue();
  const sender = new FakePushSender();
  let app: NestApplication;
  let url: string;
  let db: Kysely<Database>;
  let ana: string;
  let sara: string;
  let leo: string;
  let warden: string;
  let dune: string;

  async function call(method: string, path: string, cookie: string, body?: object) {
    const response = await fetch(`${url}/api/v1/${path}`, {
      method,
      headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : null) as UnknownAny };
  }

  async function ok(method: string, path: string, cookie: string, body?: object) {
    const answer = await call(method, path, cookie, body);
    assert.ok(answer.status < 300, `${method} ${path}: ${JSON.stringify(answer.body)}`);

    return answer.body;
  }

  const inboxOf = async (cookie: string) =>
    NotificationsResponseSchema.validate(await ok('GET', 'notifications', cookie));

  const makePublic = async (cookie: string) => {
    const { avatar } = await ok('GET', 'reading/profile', cookie);
    await ok('PUT', 'reading/profile', cookie, { avatar, isPublic: true });
  };

  const idOf = async (username: string) =>
    (
      await db
        .selectFrom('user')
        .select('id')
        .where('username', '=', username)
        .executeTakeFirstOrThrow()
    ).id;

  before(async () => {
    const started = await startTestApp({ jobs, overrides: [[PushSender, sender]] });
    ({ app, url, db } = started);
    started.metadataProvider.editions.set(DUNE.isbn, {
      book: {
        source: { provider: 'open-library', bookId: DUNE.bookId },
        title: DUNE.title,
        authors: ['Frank Herbert'],
      },
      edition: { title: DUNE.title },
    });

    ana = await signUp(url, 'ana');
    sara = await signUp(url, 'sara');
    leo = await signUp(url, 'leo');
    await signUp(url, 'warden');
    await db.updateTable('user').set({ role: 'admin' }).where('username', '=', 'warden').execute();
    warden = await readCookie(
      await callAuth(url, 'sign-in/username', { username: 'warden', password: PASSWORD }),
    );
    await makePublic(ana);
    await makePublic(sara);
    dune = (await ok('GET', `catalog/editions/${DUNE.isbn}`, ana)).book.id;

    for (const cookie of [ana, sara]) {
      await ok('POST', 'collection/owned-books', cookie, { bookId: dune });
      await ok('PUT', `reading/books/${dune}/readings/${randomUUID()}`, cookie, {
        isFinished: true,
      });
    }
  });

  after(() => app?.close());

  test('tells who follows, hiding private readers, and forgets a follow taken back', async () => {
    await ok('PUT', 'social/readers/ana/follow', sara);
    await ok('PUT', 'social/readers/ana/follow', leo);

    let inbox = await inboxOf(ana);
    assert.equal(inbox.unreadCount, 2);
    assert.deepEqual(
      inbox.items.map(({ kind, actor }) => [kind, actor?.name]),
      [
        ['follow', undefined],
        ['follow', 'sara'],
      ],
    );

    await ok('DELETE', 'social/readers/ana/follow', leo);
    inbox = await inboxOf(ana);
    assert.equal(inbox.items.length, 1);

    assert.deepEqual(await ok('GET', 'notifications/unread', ana), { count: 1 });
    await ok('POST', 'notifications/read', ana);
    assert.deepEqual(await ok('GET', 'notifications/unread', ana), { count: 0 });
    assert.equal((await inboxOf(ana)).items[0]?.isRead, true);
  });

  test('groups helpful votes, tells admins about reports, and authors about reviews taken down', async () => {
    await ok('PUT', `reading/books/${dune}/review`, ana, { text: 'Arena.', hasSpoilers: false });
    const [review] = (await ok('GET', `reading/books/${dune}/reviews`, sara)).reviews;

    await ok('PUT', `reading/reviews/${review.id}/helpful`, sara);
    await ok('PUT', `reading/reviews/${review.id}/helpful`, sara);
    await ok('PUT', `reading/reviews/${review.id}/helpful`, leo);
    await ok('DELETE', `reading/reviews/${review.id}/helpful`, leo);

    const helpful = (await inboxOf(ana)).items[0];
    assert.equal(helpful?.kind, 'helpful');
    assert.equal(helpful?.count, 1);
    assert.deepEqual(helpful?.book, { id: dune, title: 'Dune' });

    await ok('POST', `reading/reviews/${review.id}/reports`, sara, { reason: 'spam' });
    await ok('POST', `reading/reviews/${review.id}/reports`, leo, { reason: 'spam' });
    const reports = (await inboxOf(warden)).items[0];
    assert.equal(reports?.kind, 'reports');
    assert.equal(reports?.count, 2);

    await ok('DELETE', `admin/reviews/${await idOf('ana')}/${dune}`, warden, {
      rule: 'spam',
      reason: 'Links to a shop',
    });
    const [removed, ...older] = (await inboxOf(ana)).items;
    assert.deepEqual(
      { kind: removed?.kind, rule: removed?.rule, explanation: removed?.explanation },
      { kind: 'review-removed', rule: 'spam', explanation: 'Links to a shop' },
    );
    assert.deepEqual(
      older.map(({ kind }) => kind),
      ['follow'],
    );
  });

  test('sends each notice to the devices of the reader, and forgets those gone', async () => {
    assert.deepEqual(await ok('GET', 'notifications/push', ana), { publicKey: 'BPublicKey' });
    const device = (endpoint: string, locale: string) => ({
      endpoint,
      keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
      locale,
    });
    await ok(
      'PUT',
      'notifications/push/subscriptions',
      ana,
      device('https://push.test/phone', 'es'),
    );
    await ok('PUT', 'notifications/push/subscriptions', ana, device('https://push.test/old', 'en'));
    assert.equal(
      (
        await call(
          'PUT',
          'notifications/push/subscriptions',
          ana,
          device('http://push.test/x', 'es'),
        )
      ).status,
      400,
    );
    sender.gone.add('https://push.test/old');
    jobs.jobs.splice(0);
    sender.sent.splice(0);

    await ok('PUT', 'social/readers/ana/follow', leo);
    await jobs.runAll();

    assert.deepEqual(
      sender.sent.map(({ endpoint, message }) => [endpoint, message.body, message.url]),
      [['https://push.test/phone', 'Un lector con perfil privado te sigue.', '/profile']],
    );
    assert.equal((await db.selectFrom('pushSubscription').select('endpoint').execute()).length, 1);

    await ok('DELETE', 'notifications/push/subscriptions', ana, {
      endpoint: 'https://push.test/phone',
    });
    assert.equal((await db.selectFrom('pushSubscription').select('endpoint').execute()).length, 0);
  });

  test('notices a goal reached when the reader looks, and the daily round pushes the rest', async () => {
    const year = new Date().getUTCFullYear();
    await ok('PUT', `reading/goals/${year}`, ana, { target: 1 });
    await ok('PUT', `reading/goals/${year}`, sara, { target: 1 });
    jobs.jobs.splice(0);

    assert.equal((await inboxOf(ana)).items[0]?.kind, 'goal');
    assert.equal(jobs.jobs.length, 0);

    const cron = await fetch(`${url}/api/v1/cron/daily`, {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(cron.status, 204);
    assert.equal(jobs.jobs.filter(({ name }) => name === 'send-push').length, 1);
    assert.equal((await inboxOf(sara)).items[0]?.year, year);
    assert.equal((await inboxOf(ana)).items.filter(({ kind }) => kind === 'goal').length, 1);
  });

  test('is not for anybody signed out', async () => {
    assert.equal((await call('GET', 'notifications', '')).status, 401);
  });
});
