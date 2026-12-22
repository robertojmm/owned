import { UnauthorizedException } from '@owned/domain-driven-design-application';

export class RecoveryRefusedException extends UnauthorizedException {
  constructor() {
    super('That recovery code does not open that account');
  }
}
