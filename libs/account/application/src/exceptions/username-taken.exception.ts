import { ConflictException } from '@owned/domain-driven-design-application';

export class UsernameTakenException extends ConflictException {
  constructor() {
    super('That username is already taken');
  }
}
