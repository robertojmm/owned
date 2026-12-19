import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidRatingException } from '../exceptions/invalid-rating.exception';

export const MIN_RATING = 1;
export const MAX_RATING = 5;

export class Rating extends ValueObject<{ value: number }> {
  static fromNumber(value: number): Rating {
    if (!Number.isInteger(value) || value < MIN_RATING || value > MAX_RATING) {
      throw new InvalidRatingException(value);
    }

    return new Rating({ value });
  }

  toPrimitives(): number {
    return this.props.value;
  }
}
