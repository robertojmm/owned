import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { Controller, Get, Module, Query } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { QueueClient } from '@vercel/queue';

const INSTANCE = randomUUID().slice(0, 8);
const WORK_IN_MS = 1_500;
const queue = new QueueClient();

interface Job {
  run: string;
  number: number;
  failures: number;
}

function log(event: string, details: object): void {
  console.log(`SPIKE ${JSON.stringify({ event, at: Date.now(), instance: INSTANCE, ...details })}`);
}

@Controller('spike')
class SpikeController {
  @Get()
  status() {
    return { instance: INSTANCE, region: process.env.VERCEL_REGION };
  }

  @Get('send')
  async send(
    @Query('topic') topic: string,
    @Query('count') count = '1',
    @Query('fail') fail = '0',
  ) {
    const run = randomUUID().slice(0, 8);
    const jobs: Job[] = Array.from({ length: Math.min(Number(count), 10) }, (_, index) => ({
      run,
      number: index + 1,
      failures: index === 0 ? Number(fail) : 0,
    }));
    const sent = await Promise.all(
      jobs.map(job =>
        queue.send(topic, job, { idempotencyKey: `${job.run}-${job.number}` }).then(
          ({ messageId }) => ({ messageId }),
          error => ({ error: String(error) }),
        ),
      ),
    );
    log('sent', { topic, run, sent });

    return { run, sent };
  }
}

@Module({ controllers: [SpikeController] })
class SpikeModule {}

export async function startSpike(role: string): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(SpikeModule, { bodyParser: false });
  app.setGlobalPrefix('api');
  app.useBodyParser('json');

  const handle = queue.handleNodeCallback<Job>(
    async (job, { messageId, deliveryCount, topicName }) => {
      const details = { role, topicName, messageId, deliveryCount, ...job };
      log('start', details);
      await sleep(WORK_IN_MS);

      if (deliveryCount <= job.failures) {
        log('fail', details);
        throw new Error('on purpose');
      }

      log('done', details);
    },
    { retry: () => ({ afterSeconds: 5 }) },
  );

  app.use((request: never, response: never, next: () => void) => {
    const { method, originalUrl, headers } = request as {
      method: string;
      originalUrl: string;
      headers: Record<string, string>;
    };

    if (method === 'POST' && headers['ce-type']) {
      log('callback', { role, originalUrl, type: headers['ce-type'] });
      return handle(request, response);
    }

    return next();
  });

  await app.listen(process.env.PORT ?? 3000);
}
