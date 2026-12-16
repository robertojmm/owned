import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { SessionUser } from '../auth';
import { REQUEST_SESSION_KEY } from '../auth.constants';
import type { LoggedUserRequest } from '../guards';

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): SessionUser =>
    context.switchToHttp().getRequest<LoggedUserRequest>()[REQUEST_SESSION_KEY].user,
);
