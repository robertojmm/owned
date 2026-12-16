import { Uuid } from '@owned/domain-driven-design-domain';

export class UserId extends Uuid {
  // Keeps TypeScript from accepting any other Uuid as a UserId.
  declare protected readonly brand: 'user-id';

  static override generate(): UserId {
    return new UserId({ value: Uuid.generate().toPrimitives() });
  }

  static override fromString(value: string): UserId {
    return new UserId({ value: Uuid.fromString(value).toPrimitives() });
  }
}
