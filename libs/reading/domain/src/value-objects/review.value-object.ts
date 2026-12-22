import { ValueObject } from '@owned/domain-driven-design-domain';

import { InvalidReviewException } from '../exceptions/invalid-review.exception';

export const MAX_REVIEW_LENGTH = 1000;
const MAX_BLANK_LINES = 1;

export interface ReviewPrimitives {
  text: string;
  hasSpoilers: boolean;
}

export class Review extends ValueObject<ReviewPrimitives> {
  static create(text: string, hasSpoilers: boolean): Review {
    const tidy = text
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map(line => line.trimEnd())
      .join('\n')
      .replace(new RegExp(`\\n{${MAX_BLANK_LINES + 2},}`, 'g'), '\n'.repeat(MAX_BLANK_LINES + 1))
      .trim();

    if (!tidy) {
      throw new InvalidReviewException('it is empty');
    }
    if ([...tidy].length > MAX_REVIEW_LENGTH) {
      throw new InvalidReviewException(`it is longer than ${MAX_REVIEW_LENGTH} characters`);
    }

    return new Review({ text: tidy, hasSpoilers });
  }

  get text(): string {
    return this.props.text;
  }

  get hasSpoilers(): boolean {
    return this.props.hasSpoilers;
  }

  toPrimitives(): ReviewPrimitives {
    return { text: this.props.text, hasSpoilers: this.props.hasSpoilers };
  }
}
