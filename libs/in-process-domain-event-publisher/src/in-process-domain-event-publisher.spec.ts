import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';

import { DomainEvent } from '@owned/domain-driven-design-domain';

import { InProcessDomainEventPublisher } from './in-process-domain-event-publisher';

class Started extends DomainEvent<{ name: string }> {
  readonly type = 'test.started';
}

class Finished extends DomainEvent<{ score: number }> {
  readonly type = 'test.finished';
}

const started = new Started('1', { name: 'a' });
const finished = new Finished('1', { score: 10 });

function setUp() {
  const publisher = new InProcessDomainEventPublisher();
  const log: string[] = [];
  const record = (name: string) => async (event: DomainEvent) => {
    await setImmediate();
    log.push(`${name}: ${event.type}`);
  };

  return { publisher, log, record };
}

describe('InProcessDomainEventPublisher', () => {
  test('delivers each event to the handlers of its class', async () => {
    const publisher = new InProcessDomainEventPublisher();
    const names: string[] = [];
    const scores: number[] = [];
    publisher.subscribe(Started, async event => {
      names.push(event.payload.name);
    });
    publisher.subscribe(Finished, async event => {
      scores.push(event.payload.score);
    });

    await publisher.publish([started, finished]);

    assert.deepEqual(names, ['a']);
    assert.deepEqual(scores, [10]);
  });

  test('keeps the order of events and handlers', async () => {
    const { publisher, log, record } = setUp();
    publisher.subscribe(Started, record('first'));
    publisher.subscribe(Started, record('second'));
    publisher.subscribe(Finished, record('first'));

    await publisher.publish([finished, started]);

    assert.deepEqual(log, ['first: test.finished', 'first: test.started', 'second: test.started']);
  });

  test('delivers every event to the handlers of the base class', async () => {
    const { publisher, log, record } = setUp();
    publisher.subscribe(DomainEvent, record('all'));

    await publisher.publish([started, finished]);

    assert.deepEqual(log, ['all: test.started', 'all: test.finished']);
  });

  test('ignores events without handlers', async () => {
    await assert.doesNotReject(new InProcessDomainEventPublisher().publish([started]));
  });

  test('stops and fails when a handler fails', async () => {
    const { publisher, log, record } = setUp();
    publisher.subscribe(Started, async () => {
      throw new Error('handler down');
    });
    publisher.subscribe(Started, record('next'));

    await assert.rejects(publisher.publish([started, finished]), { message: 'handler down' });

    assert.deepEqual(log, []);
  });
});
