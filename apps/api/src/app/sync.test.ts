import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { sql } from 'kysely';

import type { UnknownAny } from '@owned/custom-types';

import { CRON_SECRET, signUp, startTestApp } from './test-support/test-app.js';

const ISBN = '9788466356961';
const OTHER_ISBN = '9788497596671';
const DEVICE = '11111111-1111-4111-8111-111111111111';

describe('Synchronisation', () => {
  let started: Awaited<ReturnType<typeof startTestApp>>;
  let reader: string;

  const call = async (path: string, body?: object, method = body ? 'POST' : 'GET') => {
    const response = await fetch(`${started.url}/api/v1/${path}`, {
      method,
      headers: { cookie: reader, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, body: (text ? JSON.parse(text) : undefined) as UnknownAny };
  };
  const operation = (changes: object = {}) => ({
    id: randomUUID(),
    type: 'add',
    list: 'owned',
    isbn: ISBN,
    hlc: `${String(Date.now()).padStart(15, '0')}-00000-${DEVICE}`,
    ...changes,
  });
  const kept = async (since = 0) => {
    const { body } = await call(`sync/pull?since=${since}`);

    return {
      cursor: body.cursor,
      entries: body.entries.map(({ key, isKept }: UnknownAny) => [key, isKept.value]),
    };
  };

  before(async () => {
    started = await startTestApp();
    reader = await signUp(started.url, 'reader');
  });

  after(() => started?.app.close());

  test('shows on the web what a device sends, and to a device what the web changes', async () => {
    const pushed = await call('sync/push', { operations: [operation()] });
    assert.equal(pushed.status, 200, JSON.stringify(pushed.body));
    assert.equal(pushed.body.results[0].status, 'accepted');
    assert.ok(Math.abs(pushed.body.serverTime - Date.now()) < 10_000);

    const [book] = (await call('collection/owned-books')).body;
    assert.equal(book.entries[0].isbn, ISBN);

    const { cursor, entries } = await kept();
    assert.deepEqual(entries, [[`owned:isbn:${ISBN}`, true]]);

    await call(`collection/owned-books/${book.entries[0].id}`, undefined, 'DELETE');
    assert.deepEqual((await kept(cursor)).entries, [[`owned:isbn:${ISBN}`, false]]);
  });

  test('follows a book written by hand when its ISBN is corrected', async () => {
    const book = { title: 'Cuentos', authors: ['Ana'] };
    const { id } = (await call('catalog/books', { ...book, edition: { isbn: ISBN } })).body;
    await call('collection/owned-books', { bookId: id, isbn: ISBN });
    const { cursor } = await kept();

    const edit = (changes: object) =>
      call(`catalog/books/${id}`, { ...book, ...changes }, 'PUT').then(({ status }) =>
        assert.ok(status < 300, String(status)),
      );

    await edit({ title: 'Cuentos del sur', edition: { isbn: ISBN } });
    assert.deepEqual(await kept(cursor), { cursor, entries: [] });

    await edit({ edition: { isbn: OTHER_ISBN } });
    assert.deepEqual((await kept(cursor)).entries.sort(), [
      [`owned:isbn:${ISBN}`, false],
      [`owned:isbn:${OTHER_ISBN}`, true],
    ]);

    await call(`catalog/books/${id}`, undefined, 'DELETE');
    assert.deepEqual((await kept(cursor)).entries.sort(), [
      [`owned:isbn:${ISBN}`, false],
      [`owned:isbn:${OTHER_ISBN}`, false],
    ]);
  });

  test('shows on the web what a device reads, and to a device what the web changes', async () => {
    const book = { title: 'Leído', authors: ['Ana'] };
    const { id: bookId } = (await call('catalog/books', book)).body;
    const reading = { id: randomUUID(), isFinished: true, finishedOn: '2026-01-02' };
    const { id, hlc } = operation();
    const push = async (change: object) =>
      (await call('sync/push', { operations: [{ id, hlc, bookId, ...change }] })).body.results[0];

    assert.equal((await push({ type: 'save-reading', reading })).reason, 'not-owned');
    await call('collection/owned-books', { bookId });
    const { cursor } = await kept();
    assert.equal(
      (await push({ id: randomUUID(), type: 'save-reading', reading })).status,
      'accepted',
    );
    assert.deepEqual((await call('reading/books')).body[0].readings, [reading]);

    const rated = await call(`reading/books/${bookId}/rating`, { rating: 4 }, 'PUT');
    assert.equal(rated.status, 200);
    const { readings } = (await call(`sync/pull?since=${cursor}`)).body;
    assert.deepEqual(
      readings.map(({ value }: { value: unknown }) => value),
      [{ isFinished: true, finishedOn: '2026-01-02' }, 4],
    );

    for (const change of [
      { type: 'rate', rating: 6 },
      { type: 'save-reading', reading: { ...reading, finishedOn: 'yesterday' } },
      { type: 'remove-reading' },
      { type: 'lend' },
    ]) {
      const operations = [{ id, hlc, bookId, ...change }];
      assert.equal((await call('sync/push', { operations })).status, 400);
    }

    const rereading = { id: randomUUID(), isFinished: false, page: 50, pages: 200 };
    const { cursor: beforeProgress } = (await call(`sync/pull?since=${cursor}`)).body;
    assert.equal(
      (await push({ id: randomUUID(), type: 'save-reading', reading: rereading })).status,
      'accepted',
    );
    assert.deepEqual(
      (await call(`sync/pull?since=${beforeProgress}`)).body.readings.map(
        ({ value }: { value: unknown }) => value,
      ),
      [{ isFinished: false, page: 50, pages: 200 }],
    );
    assert.equal(
      (await push({ id: randomUUID(), type: 'save-reading', reading: { ...rereading, page: 201 } }))
        .status,
      'rejected',
    );
  });

  test('forgets once a day the changes applied more than a month ago, without letting them undo what came later', async () => {
    const old = operation({ isbn: OTHER_ISBN });
    const recent = operation({
      type: 'remove',
      isbn: OTHER_ISBN,
      hlc: `${String(Date.now() + 1000).padStart(15, '0')}-00000-${DEVICE}`,
    });
    await call('sync/push', { operations: [old] });
    await call('sync/push', { operations: [recent] });
    await started.db
      .updateTable('processedOperation')
      .set({ processedAt: sql`now() - interval '31 days'` })
      .where('operationId', '=', old.id)
      .execute();

    const cron = await fetch(`${started.url}/api/v1/cron/daily`, {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(cron.status, 204);

    const left = await started.db
      .selectFrom('processedOperation')
      .select('operationId')
      .where('operationId', 'in', [old.id, recent.id])
      .execute();
    assert.deepEqual(
      left.map(({ operationId }) => operationId),
      [recent.id],
    );

    const again = await call('sync/push', { operations: [old] });
    assert.equal(again.status, 200);
    assert.equal(again.body.results[0].status, 'superseded');
    assert.deepEqual(
      (await kept()).entries.find(([key]: [string]) => key === `owned:isbn:${OTHER_ISBN}`),
      [`owned:isbn:${OTHER_ISBN}`, false],
    );
  });

  test('needs a session, and changes that can be understood', async () => {
    assert.equal((await fetch(`${started.url}/api/v1/sync/pull`)).status, 401);
    assert.equal((await fetch(`${started.url}/api/v1/sync/push`, { method: 'POST' })).status, 401);

    for (const body of [
      {},
      { operations: [] },
      { operations: [operation({ hlc: 'yesterday' })] },
      { operations: [operation({ list: 'lent' })] },
      { operations: Array.from({ length: 101 }, () => operation()) },
    ]) {
      assert.equal((await call('sync/push', body)).status, 400);
    }
    assert.equal((await call('sync/pull?since=-1')).status, 400);
  });
});
