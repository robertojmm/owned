import type { DomainEvent } from '@owned/domain-driven-design-domain';

export abstract class DomainEventPublisher {
  abstract publish(events: readonly DomainEvent[]): Promise<void>;
}
