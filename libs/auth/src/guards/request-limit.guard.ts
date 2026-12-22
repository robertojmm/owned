import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { REQUEST_LIMIT_KEY } from '../auth.constants';
import type { RequestLimit } from '../decorators/limit-requests.decorator';
import { HashedRateLimitStorage } from '../hashed-rate-limit-storage';

interface IncomingRequest {
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

@Injectable()
export class RequestLimitGuard implements CanActivate {
  constructor(
    @Inject(HashedRateLimitStorage)
    private readonly storage: HashedRateLimitStorage,
    @Inject(Reflector)
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const limit = this.reflector.getAllAndOverride<RequestLimit>(REQUEST_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const ip = ipOf(context.switchToHttp().getRequest<IncomingRequest>());

    if (!limit || !ip) {
      return true;
    }

    const { allowed, retryAfter } = await this.storage.consume(`${limit.name}:${ip}`, {
      window: limit.windowInSeconds,
      max: limit.max,
    });

    if (!allowed) {
      context.switchToHttp().getResponse().setHeader('Retry-After', String(retryAfter));
      throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    }

    return true;
  }
}

function ipOf({ headers, socket }: IncomingRequest): string | undefined {
  const [forwarded] = String(headers['x-forwarded-for'] ?? '').split(',');

  return firstOf(headers['x-real-ip']) || forwarded?.trim() || socket?.remoteAddress;
}

function firstOf(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
