import {
  type ArgumentsHost,
  Catch,
  HttpStatus,
  Logger,
  type ExceptionFilter as NestExceptionFilter,
} from '@nestjs/common';

import {
  ApplicationException,
  ConflictException,
  NotFoundException,
  TooManyRequestsException,
  UnauthorizedException,
  UnavailableException,
} from '@owned/domain-driven-design-application';
import { DomainException, InvariantViolationException } from '@owned/domain-driven-design-domain';

@Catch(DomainException, ApplicationException)
export class ExceptionFilter implements NestExceptionFilter {
  private readonly logger = new Logger(ExceptionFilter.name);

  catch(exception: DomainException | ApplicationException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse();
    const statusCode = getStatusCode(exception);

    if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(exception.message, exception.stack);
      response.status(statusCode).json({ statusCode, message: 'Internal server error' });
      return;
    }

    if (statusCode === HttpStatus.SERVICE_UNAVAILABLE) {
      this.logger.warn({ message: exception.message, cause: String(exception.cause) });
    }

    response
      .status(statusCode)
      .json({ statusCode, error: exception.name, message: exception.message });
  }
}

function getStatusCode(exception: DomainException | ApplicationException): HttpStatus {
  if (exception instanceof NotFoundException) {
    return HttpStatus.NOT_FOUND;
  }
  if (exception instanceof ConflictException) {
    return HttpStatus.CONFLICT;
  }
  if (exception instanceof UnauthorizedException) {
    return HttpStatus.UNAUTHORIZED;
  }
  if (exception instanceof TooManyRequestsException) {
    return HttpStatus.TOO_MANY_REQUESTS;
  }
  if (exception instanceof UnavailableException) {
    return HttpStatus.SERVICE_UNAVAILABLE;
  }
  // Requests are validated beforehand, so a broken invariant is a bug of ours.
  if (exception instanceof DomainException && !(exception instanceof InvariantViolationException)) {
    return HttpStatus.UNPROCESSABLE_ENTITY;
  }

  return HttpStatus.INTERNAL_SERVER_ERROR;
}
