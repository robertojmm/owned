import { ConflictException } from '@owned/domain-driven-design-application';

export class TooManySuggestionsException extends ConflictException {
  constructor(limit: number) {
    super(`No more than ${limit} suggestions can wait at once`);
  }
}
