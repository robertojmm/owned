import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { REQUEST_SESSION_KEY } from '../auth.constants';
import { canInCatalog } from '../can';
import type { LoggedUserRequest } from './auth.guard';

@Injectable()
export class CuratorGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<LoggedUserRequest>()[REQUEST_SESSION_KEY];

    if (!canInCatalog(user, 'curate')) {
      throw new ForbiddenException();
    }

    return true;
  }
}
