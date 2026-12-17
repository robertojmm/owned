import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { CLOUD_EVENT_TYPE_V2BETA, QueueClient } from '@vercel/queue';

import type { UnknownAny } from '@owned/custom-types';
import { VercelJobQueue } from '@owned/job-queue';

import { configureWorker } from '../configure-worker.js';
import { FakeJobQueue } from './test-support/fake-job-queue.js';
import { CRON_SECRET, signUp, startTestApp } from './test-support/test-app.js';

const ISBN = '9788466356961';
const UNKNOWN_ISBN = '9788497596671';
const ANOTHER_UNKNOWN_ISBN = '9788491677161';
const IT = {
  book: {
    source: { provider: 'open-library', bookId: 'OL2W' },
    title: 'It',
    authors: ['Stephen King'],
  },
  edition: { title: 'It' },
};

describe('Pending books in the background', () => {
  const jobs = new FakeJobQueue();
  let started: Awaited<ReturnType<typeof startTestApp>>;
  let reader: string;

  const callCron = async (headers: Record<string, string> = {}) =>
    (await fetch(`${started.url}/api/v1/cron/pending-books`, { headers })).status;

  async function getJson(path: string): Promise<UnknownAny> {
    return (
      await fetch(`${started.url}/api/v1/collection/${path}`, { headers: { cookie: reader } })
    ).json();
  }

  async function keep(list: string, isbn: string): Promise<void> {
    const response = await fetch(`${started.url}/api/v1/collection/${list}`, {
      method: 'POST',
      headers: { cookie: reader, 'content-type': 'application/json' },
      body: JSON.stringify({ isbn }),
    });
    assert.equal(response.status, 201, await response.text());
  }

  before(async () => {
    started = await startTestApp({ jobs });
    reader = await signUp(started.url, 'reader');
  });

  after(() => started?.app.close());

  test('are completed without the reader coming back', async () => {
    await keep('owned-books', ISBN);
    assert.deepEqual(jobs.jobs, [
      {
        name: 'identify-pending-books',
        data: { isbns: [ISBN], attempt: 1 },
        delayInSeconds: 60,
      },
    ]);

    started.metadataProvider.editions.set(ISBN, IT);
    await jobs.runAll();

    assert.deepEqual((await getJson('pending-books')).ownedBooks, []);
    const [book] = await getJson('owned-books');
    assert.equal(book.title, 'It');
  });

  test('are asked for again once a day, only by the cron of Vercel', async () => {
    await keep('wanted-books', UNKNOWN_ISBN);
    jobs.jobs.length = 0;

    assert.equal(await callCron(), 401);
    assert.equal(await callCron({ authorization: 'Bearer something-else' }), 401);
    assert.deepEqual(jobs.jobs, []);

    assert.equal(await callCron({ authorization: `Bearer ${CRON_SECRET}` }), 204);
    assert.deepEqual(
      jobs.jobs.map(({ data }) => data),
      [{ isbns: [UNKNOWN_ISBN], attempt: 1 }],
    );

    await jobs.runAll();
    assert.equal((await getJson('pending-books')).wantedBooks.length, 1);
  });

  test('are added many at once, the known ones straight away', async () => {
    const collector = await signUp(started.url, 'collector');
    jobs.jobs.length = 0;

    const addMany = (isbns: string[]) =>
      fetch(`${started.url}/api/v1/collection/owned-books/bulk`, {
        method: 'POST',
        headers: { cookie: collector, 'content-type': 'application/json' },
        body: JSON.stringify({ isbns }),
      });

    const response = await addMany([ISBN, ANOTHER_UNKNOWN_ISBN, 'not an isbn']);
    assert.equal(response.status, 200);
    const results = (await response.json()) as UnknownAny[];
    assert.deepEqual(
      results.map(({ isbn, status }) => [isbn, status]),
      [
        [ISBN, 'added'],
        [ANOTHER_UNKNOWN_ISBN, 'pending'],
        ['not an isbn', 'invalid'],
      ],
    );
    assert.deepEqual(jobs.jobs, [
      {
        name: 'identify-pending-books',
        data: { isbns: [ANOTHER_UNKNOWN_ISBN], attempt: 1 },
        delayInSeconds: 0,
      },
    ]);

    assert.equal((await addMany([])).status, 400);
    assert.equal((await addMany(Array(301).fill(ISBN))).status, 400);
  });
});

describe('The worker in Vercel', () => {
  test('runs the jobs that the queue delivers', async () => {
    const acknowledged: string[] = [];
    const server = createServer((request, response) => {
      acknowledged.push(`${request.method} ${request.url}`);
      response.writeHead(200, { 'content-type': 'application/json' }).end('{}');
    });
    await new Promise<void>(resolve => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    const queue = new VercelJobQueue(
      new QueueClient({
        region: 'fra1',
        token: 'test',
        deploymentId: null,
        resolveBaseUrl: () => new URL(`http://localhost:${port}`),
      }),
    );
    const { app, url } = await startTestApp({ jobs: queue, configure: configureWorker });

    try {
      const received: unknown[] = [];
      queue.handle('greet', async data => void received.push(data));
      const inAnHour = new Date(Date.now() + 3_600_000).toISOString();

      const response = await fetch(`${url}/index`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'ce-type': CLOUD_EVENT_TYPE_V2BETA,
          'ce-vqsqueuename': 'jobs',
          'ce-vqsconsumergroup': 'worker',
          'ce-vqsmessageid': 'm1',
          'ce-vqsreceipthandle': 'lease-1',
          'ce-vqsdeliverycount': '1',
          'ce-vqscreatedat': new Date().toISOString(),
          'ce-vqsexpiresat': inAnHour,
          'ce-vqsvisibilitydeadline': inAnHour,
        },
        body: JSON.stringify({ name: 'greet', data: { to: 'José' } }),
      });

      assert.equal(response.status, 200, await response.text());
      assert.deepEqual(received, [{ to: 'José' }]);
      assert.deepEqual(acknowledged, ['DELETE /api/v3/topic/jobs/consumer/worker/lease/lease-1']);
    } finally {
      await app.close();
      server.closeAllConnections();
      server.close();
    }
  });
});
