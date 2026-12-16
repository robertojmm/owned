import { v4, validate } from 'uuid';

import { invariant } from './invariant';
import { ValueObject } from './value-object';

export class Uuid extends ValueObject<{ value: string }> {
  protected constructor(props: { value: string }) {
    super(props);
  }

  static generate(): Uuid {
    return new Uuid({ value: v4() });
  }

  static fromString(value: string): Uuid {
    invariant(`Invalid uuid: '${value}'`, validate(value));

    return new Uuid({ value: value.toLowerCase() });
  }

  isEqualTo(other: Uuid): boolean {
    return this.constructor === other.constructor && this.props.value === other.props.value;
  }

  toPrimitives(): string {
    return this.props.value;
  }
}
