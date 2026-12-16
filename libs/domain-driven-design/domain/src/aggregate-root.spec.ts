import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { AggregateRoot } from './aggregate-root';
import { DomainEvent } from './domain-event';

class Renamed extends DomainEvent<{ name: string }> {
  readonly type = 'test.renamed';
}

class Reader extends AggregateRoot<string, Renamed> {
  rename(name: string) {
    this.apply(new Renamed(this.id, { name }));
  }
}

const namesOf = (events: Renamed[]) => events.map(event => event.payload.name);

describe('AggregateRoot', () => {
  test('starts without events', () => {
    const reader = new Reader('1');

    assert.ok(!reader.hasEvents());
    assert.deepEqual(reader.getEvents(), []);
  });

  test('keeps the events in the order they happened', () => {
    const reader = new Reader('1');

    reader.rename('a');
    reader.rename('b');

    assert.ok(reader.hasEvents());
    assert.deepEqual(namesOf(reader.getEvents()), ['a', 'b']);
  });

  test('forgets the events once pulled', () => {
    const reader = new Reader('1');
    reader.rename('a');

    assert.deepEqual(namesOf(reader.pullEvents()), ['a']);
    assert.ok(!reader.hasEvents());

    reader.rename('b');

    assert.deepEqual(namesOf(reader.pullEvents()), ['b']);
  });

  test('is isolated from the arrays it returns', () => {
    const reader = new Reader('1');
    reader.rename('a');

    reader.getEvents().pop();

    assert.equal(reader.getEvents().length, 1);
  });
});
