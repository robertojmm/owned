import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';

import { Auth, Session } from '../auth';
import { AUTH, REQUEST_SESSION_KEY } from '../auth.constants';

export type LoggedUserRequest = Request & {
  [REQUEST_SESSION_KEY]: Session;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH)
    private readonly auth: Auth,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const session = await this.auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session) {
      throw new UnauthorizedException();
    }

    request[REQUEST_SESSION_KEY] = session;

    return true;
  }
}
