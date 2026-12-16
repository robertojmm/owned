import type { AggregateRoot, EntityId } from '@owned/domain-driven-design-domain';

export abstract class Repository<Aggregate extends AggregateRoot<EntityId>> {
  abstract save(aggregate: Aggregate): Promise<void>;
}
