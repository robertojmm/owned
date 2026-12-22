import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { REQUEST_SESSION_KEY } from '../auth.constants';
import { isDemo } from '../demo';
import type { LoggedUserRequest } from './auth.guard';

export const NOT_IN_DEMO = 'NOT_IN_DEMO';

export function refuseDemo(user: { role?: string | null }): void {
  if (isDemo(user)) {
    throw new ForbiddenException({
      statusCode: 403,
      error: NOT_IN_DEMO,
      message: 'Not available in a demo account',
    });
  }
}

@Injectable()
export class NotInDemoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    refuseDemo(context.switchToHttp().getRequest<LoggedUserRequest>()[REQUEST_SESSION_KEY].user);

    return true;
  }
}
