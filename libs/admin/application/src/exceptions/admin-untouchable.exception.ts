import { ConflictException } from '@owned/domain-driven-design-application';

export class AdminUntouchableException extends ConflictException {
  constructor() {
    super('An administrator cannot be managed from the panel');
  }
}
