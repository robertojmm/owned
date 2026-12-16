import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { parseCookies } from 'better-auth/cookies';
import { v4, validate } from 'uuid';

import type { Auth } from '../auth';
import { AUTH, REQUEST_SESSION_KEY } from '../auth.constants';

const GUEST_COOKIE = 'guest_id';

/** Lets anybody in. Guests are told apart by a cookie, and are not stored anywhere. */
@Injectable()
export class GuestGuard implements CanActivate {
  constructor(
    @Inject(AUTH)
    private readonly auth: Auth,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest();
    let id = parseCookies(request.headers.cookie ?? '').get(GUEST_COOKIE);

    if (!id || !validate(id)) {
      id = v4();
      http.getResponse().cookie(GUEST_COOKIE, id, {
        httpOnly: true,
        sameSite: 'lax',
        secure: this.auth.options.baseURL?.toString().startsWith('https://') ?? false,
        path: '/api',
      });
    }

    request[REQUEST_SESSION_KEY] = { user: { id } };

    return true;
  }
}
