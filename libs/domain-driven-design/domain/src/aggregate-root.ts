import type { DomainEvent } from './domain-event';
import { Entity, type EntityId } from './entity';

export abstract class AggregateRoot<
  Id extends EntityId,
  Event extends DomainEvent = DomainEvent,
> extends Entity<Id> {
  #domainEvents: Event[] = [];

  pullEvents(): Event[] {
    const events = this.#domainEvents;

    this.#domainEvents = [];

    return events;
  }

  getEvents(): Event[] {
    return [...this.#domainEvents];
  }

  hasEvents(): boolean {
    return this.#domainEvents.length > 0;
  }

  protected apply(event: Event): void {
    this.#domainEvents.push(event);
  }
}
