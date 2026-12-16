import type { UnknownAny } from '@owned/custom-types';
import { DomainEventPublisher } from '@owned/domain-driven-design-application';
import type { DomainEvent } from '@owned/domain-driven-design-domain';

type DomainEventClass<Event extends DomainEvent> = abstract new (...args: UnknownAny[]) => Event;

export type DomainEventHandler<Event extends DomainEvent> = (event: Event) => Promise<void>;

interface Subscription {
  eventClass: DomainEventClass<DomainEvent>;
  handler: DomainEventHandler<UnknownAny>;
}

export class InProcessDomainEventPublisher extends DomainEventPublisher {
  readonly #subscriptions: Subscription[] = [];

  subscribe<Event extends DomainEvent>(
    eventClass: DomainEventClass<Event>,
    handler: DomainEventHandler<Event>,
  ): void {
    this.#subscriptions.push({ eventClass, handler });
  }

  /** Handlers run one by one, and their errors reach the publisher so that it can roll back. */
  async publish(events: readonly DomainEvent[]): Promise<void> {
    for (const event of events) {
      for (const { eventClass, handler } of this.#subscriptions) {
        if (event instanceof eventClass) {
          await handler(event);
        }
      }
    }
  }
}
