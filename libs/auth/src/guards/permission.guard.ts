import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { Auth } from '../auth';
import { AUTH, PERMISSIONS_KEY, REQUEST_SESSION_KEY } from '../auth.constants';
import { LoggedUserRequest } from './auth.guard';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    @Inject(AUTH)
    private readonly auth: Auth,
    @Inject(Reflector)
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required?.length) {
      return true;
    }

    const session = context.switchToHttp().getRequest<LoggedUserRequest>()[REQUEST_SESSION_KEY];

    const { success } = await this.auth.api.userHasPermission({
      body: {
        userId: session.user.id,
        permissions: this.mapPermissionArrayToRecord(required),
      },
    });

    if (!success) {
      throw new ForbiddenException();
    }
    return true;
  }

  private mapPermissionArrayToRecord(permissions: string[]): Record<string, string[]> {
    return permissions.reduce(
      (permissions, current) => {
        const [name, permission] = current.split(':');

        permissions[name] ??= [];
        permissions[name].push(permission);

        return permissions;
      },
      {} as Record<string, string[]>,
    );
  }
}
