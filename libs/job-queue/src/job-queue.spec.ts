import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { Logger } from '@nestjs/common';

import { BullMqJobQueue } from './adapters/bullmq-job-queue';
import { InMemoryJobQueue } from './adapters/in-memory-job-queue';
import { VercelJobQueue } from './adapters/vercel-job-queue';
import type { JobQueue } from './job-queue';
import { startFakeVercelQueue } from './test-support/fake-vercel-queue';

const POLICY = { maxAttempts: 3, delayInSeconds: 0.1 };
const QUIET_TIME_IN_MS = 500;
const REDIS_URL = process.env.TEST_REDIS_URL;

interface RunningQueue {
  queue: JobQueue;
  start(): void;
  stop(): Promise<void>;
}

const adapters: Record<string, { start(): Promise<RunningQueue>; skip?: string | false }> = {
  'in memory': {
    start: async () => {
      const queue = new InMemoryJobQueue(POLICY);

      return { queue, start: () => undefined, stop: async () => queue.onModuleDestroy() };
    },
  },
  BullMQ: {
    skip: !REDIS_URL && 'TEST_REDIS_URL is missing',
    start: async () => {
      const queue = new BullMqJobQueue(REDIS_URL ?? '', POLICY, `test-${randomUUID()}`);

      return {
        queue,
        start: () => queue.onApplicationBootstrap(),
        stop: () => queue.onModuleDestroy(),
      };
    },
  },
  'Vercel Queues': {
    start: async () => {
      const server = await startFakeVercelQueue();
      const queue = new VercelJobQueue(server.client, POLICY);

      return { queue, start: () => server.connect(queue), stop: server.stop };
    },
  },
};

for (const [name, adapter] of Object.entries(adapters)) {
  describe(`The job queue, with ${name}`, { skip: adapter.skip }, () => {
    let running: RunningQueue;
    let queue: JobQueue;

    beforeEach(async () => {
      Logger.overrideLogger(false);
      running = await adapter.start();
      queue = running.queue;
    });

    afterEach(() => running.stop());

    test('gives each job to the handler of its name', async () => {
      const greeted: unknown[] = [];
      const counted: unknown[] = [];
      queue.handle('greet', async data => void greeted.push(data));
      queue.handle('count', async data => void counted.push(data));
      running.start();

      await queue.add({ name: 'greet', data: { to: ['Ana', 'José'] } });
      await queue.add({ name: 'count', data: { upTo: 3 } });

      await waitUntil(() => greeted.length + counted.length === 2);
      assert.deepEqual(greeted, [{ to: ['Ana', 'José'] }]);
      assert.deepEqual(counted, [{ upTo: 3 }]);
    });

    test('waits for as long as asked', async () => {
      let ranAt = 0;
      queue.handle('late', async () => {
        ranAt = Date.now();
      });
      running.start();

      const addedAt = Date.now();
      await queue.add({ name: 'late', data: {} }, { delayInSeconds: 1 });

      await waitUntil(() => ranAt > 0);
      assert.ok(ranAt - addedAt >= 950, `ran after ${ranAt - addedAt} ms`);
    });

    test('runs one job at a time', async () => {
      let current = 0;
      let most = 0;
      let done = 0;
      queue.handle('slow', async () => {
        most = Math.max(most, ++current);
        await sleep(50);
        current--;
        done++;
      });
      running.start();

      await Promise.all([1, 2, 3, 4].map(data => queue.add({ name: 'slow', data })));

      await waitUntil(() => done === 4);
      assert.equal(most, 1);
    });

    test('tries again a job that fails, and no more once it goes well', async () => {
      let attempts = 0;
      queue.handle('shaky', async () => {
        if (++attempts < 2) {
          throw new Error('on purpose');
        }
      });
      running.start();

      await queue.add({ name: 'shaky', data: {} });

      await waitUntil(() => attempts === 2);
      await sleep(QUIET_TIME_IN_MS);
      assert.equal(attempts, 2);
    });

    test('gives up on a job that always fails, and goes on with the others', async () => {
      let attempts = 0;
      let others = 0;
      queue.handle('broken', async () => {
        attempts++;
        throw new Error('on purpose');
      });
      queue.handle('fine', async () => void others++);
      running.start();

      await queue.add({ name: 'broken', data: {} });
      await queue.add({ name: 'fine', data: {} });

      await waitUntil(() => attempts === POLICY.maxAttempts && others === 1);
      await sleep(QUIET_TIME_IN_MS);
      assert.equal(attempts, POLICY.maxAttempts);
      assert.equal(others, 1);
    });
  });
}

async function waitUntil(isDone: () => boolean): Promise<void> {
  const deadline = Date.now() + 10_000;

  while (!isDone()) {
    assert.ok(Date.now() < deadline, 'It took too long');
    await sleep(10);
  }
}
