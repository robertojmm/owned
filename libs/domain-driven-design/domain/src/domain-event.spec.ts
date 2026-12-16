import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { DomainEvent } from './domain-event';
import { Uuid } from './uuid.value-object';

class Renamed extends DomainEvent<{ name: string }> {
  readonly type = 'test.renamed';
}

describe('DomainEvent', () => {
  test('has a unique id', () => {
    const create = () => new Renamed('1', { name: 'a' });

    assert.ok(!create().id.isEqualTo(create().id));
  });

  test('occurs now by default', () => {
    const before = Date.now();

    const { occurredOn } = new Renamed('1', { name: 'a' });

    assert.ok(occurredOn.getTime() >= before && occurredOn.getTime() <= Date.now());
  });

  test('can be rebuilt with its original date and id', () => {
    const occurredOn = new Date('2026-01-01');

    const id = Uuid.generate();

    const event = new Renamed('1', { name: 'a' }, occurredOn, id);

    assert.equal(event.occurredOn, occurredOn);
    assert.equal(event.id, id);
  });

  test('is isolated from later changes to its source payload', () => {
    const payload = { name: 'a' };
    const event = new Renamed('1', payload);

    payload.name = 'b';

    assert.equal(event.payload.name, 'a');
    assert.ok(Object.isFrozen(event.payload));
  });

  test('serializes everything needed to publish it', () => {
    const event = new Renamed('1', { name: 'a' }, new Date('2026-01-01'));

    assert.deepEqual(JSON.parse(JSON.stringify(event)), {
      id: event.id.toPrimitives(),
      type: 'test.renamed',
      aggregateId: '1',
      occurredOn: '2026-01-01T00:00:00.000Z',
      payload: { name: 'a' },
    });
  });
});
