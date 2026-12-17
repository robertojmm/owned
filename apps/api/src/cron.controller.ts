import { createHash, timingSafeEqual } from 'node:crypto';
import {
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

import { RequeuePendingBooksUseCase } from '@owned/collection-application';

import { APP_CONFIG, AppConfig } from './app.config';

@ApiExcludeController()
@Controller('v1/cron')
export class CronController {
  constructor(
    @Inject(APP_CONFIG)
    private readonly config: AppConfig,
    @Inject(RequeuePendingBooksUseCase)
    private readonly requeuePendingBooks: RequeuePendingBooksUseCase,
  ) {}

  @Get('pending-books')
  @HttpCode(HttpStatus.NO_CONTENT)
  async requeue(@Headers('authorization') authorization = ''): Promise<void> {
    const { cronSecret } = this.config;

    if (!cronSecret || !areEqual(authorization, `Bearer ${cronSecret}`)) {
      throw new UnauthorizedException();
    }

    await this.requeuePendingBooks.execute();
  }
}

function areEqual(one: string, other: string): boolean {
  return timingSafeEqual(hash(one), hash(other));
}

function hash(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}
