interface Equatable {
  isEqualTo(other: unknown): boolean;
}

export type EntityId = string | number | Equatable;

export abstract class Entity<Id extends EntityId> {
  constructor(readonly id: Id) {}

  isEqualTo(other: Entity<Id>): boolean {
    if (this.constructor !== other.constructor) {
      return false;
    }

    const id: EntityId = this.id;

    return typeof id === 'object' ? id.isEqualTo(other.id) : id === other.id;
  }
}
