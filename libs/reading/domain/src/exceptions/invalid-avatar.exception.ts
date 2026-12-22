import { DomainException } from '@owned/domain-driven-design-domain';

export class InvalidAvatarException extends DomainException {
  constructor(reason: string) {
    super(`Invalid avatar: ${reason}`);
  }
}
