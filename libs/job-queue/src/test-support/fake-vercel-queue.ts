import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { CLOUD_EVENT_TYPE_V2BETA, QueueClient } from '@vercel/queue';

import type { VercelJobQueue } from '../adapters/vercel-job-queue';

const ONE_SECOND_IN_MS = 1_000;
const ONE_HOUR_IN_MS = 3_600_000;

interface Message {
  id: string;
  topic: string;
  payload: unknown;
  deliveries: number;
}

export async function startFakeVercelQueue() {
  const messages = new Map<string, Message>();
  const timers = new Set<NodeJS.Timeout>();
  let consumer: VercelJobQueue | undefined;
  let lastDelivery = Promise.resolve();
  let sent = 0;

  const deliverLater = (message: Message, delayInSeconds: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      lastDelivery = lastDelivery.then(() => deliver(message));
    }, delayInSeconds * ONE_SECOND_IN_MS);
    timers.add(timer);
  };

  const deliver = async (message: Message) => {
    message.deliveries++;
    const response = { status: () => response, json: () => undefined, end: () => undefined };

    await consumer?.handleRequest(
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'ce-type': CLOUD_EVENT_TYPE_V2BETA,
          'ce-vqsqueuename': message.topic,
          'ce-vqsconsumergroup': 'worker',
          'ce-vqsmessageid': message.id,
          'ce-vqsreceipthandle': message.id,
          'ce-vqsdeliverycount': String(message.deliveries),
          'ce-vqscreatedat': new Date().toISOString(),
          'ce-vqsexpiresat': new Date(Date.now() + ONE_HOUR_IN_MS).toISOString(),
          'ce-vqsvisibilitydeadline': new Date(Date.now() + ONE_HOUR_IN_MS).toISOString(),
        },
        body: message.payload,
      },
      response,
    );
  };

  const server = createServer(async (request, response) => {
    const body = await readJson(request);
    const path = (request.url ?? '').split('/').slice(1);
    const lease = path.at(-1) ?? '';

    if (request.method === 'POST') {
      const message = { id: `m${++sent}`, topic: lease, payload: body, deliveries: 0 };
      messages.set(message.id, message);
      deliverLater(message, Number(request.headers['vqs-delay-seconds'] ?? 0));
      response.writeHead(201, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ messageId: message.id }));
      return;
    }

    const message = messages.get(lease);

    if (!message) {
      response.writeHead(404).end();
      return;
    }
    if (request.method === 'DELETE') {
      messages.delete(lease);
    } else {
      deliverLater(
        message,
        (body as { visibilityTimeoutSeconds: number }).visibilityTimeoutSeconds,
      );
    }
    response.writeHead(200, { 'content-type': 'application/json' }).end('{}');
  });
  await new Promise<void>(resolve => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;

  return {
    client: new QueueClient({
      region: 'fra1',
      token: 'test',
      deploymentId: null,
      resolveBaseUrl: () => new URL(`http://localhost:${port}`),
    }),
    connect: (queue: VercelJobQueue) => {
      consumer = queue;
    },
    stop: async () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
      await lastDelivery;
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    },
  };
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  const text = Buffer.concat(chunks).toString();

  return text ? JSON.parse(text) : undefined;
}
