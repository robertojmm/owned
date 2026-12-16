import { Uuid } from './uuid.value-object';

export abstract class DomainEvent<Payload extends object = object> {
  abstract readonly type: string;

  readonly payload: Readonly<Payload>;

  constructor(
    readonly aggregateId: string,
    payload: Payload,
    readonly occurredOn: Date = new Date(),
    readonly id: Uuid = Uuid.generate(),
  ) {
    this.payload = Object.freeze({ ...payload });
  }
}
