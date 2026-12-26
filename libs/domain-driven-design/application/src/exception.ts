import type { Nullish } from '@owned/custom-types';

export class ApplicationException extends Error {
  constructor(message: string, options?: Nullish<ErrorOptions>) {
    super(message, options);

    this.name = new.target.name;
  }
}

export class NotFoundException extends ApplicationException {
  constructor(resource: string, id: string, options?: Nullish<ErrorOptions>) {
    super(`${resource} not found: '${id}'`, options);
  }
}

export class ConflictException extends ApplicationException {}

export class UnavailableException extends ApplicationException {}

export class UnauthorizedException extends ApplicationException {}

export class TooManyRequestsException extends ApplicationException {}
