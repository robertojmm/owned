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

import {
  CloseExpiredDemosUseCase,
  DeleteExpiredInvitationsUseCase,
} from '@owned/account-application';
import { ForgetResolvedSuggestionsUseCase } from '@owned/admin-application';
import { RequeuePendingBooksUseCase } from '@owned/collection-application';
import { TendNotificationsUseCase } from '@owned/notifications-application';
import { ForgetOldOperationsUseCase } from '@owned/sync-server';

import { APP_CONFIG, AppConfig } from './app.config';

@ApiExcludeController()
@Controller('v1/cron')
export class CronController {
  constructor(
    @Inject(APP_CONFIG)
    private readonly config: AppConfig,
    @Inject(RequeuePendingBooksUseCase)
    private readonly requeuePendingBooks: RequeuePendingBooksUseCase,
    @Inject(CloseExpiredDemosUseCase)
    private readonly closeExpiredDemos: CloseExpiredDemosUseCase,
    @Inject(DeleteExpiredInvitationsUseCase)
    private readonly deleteExpiredInvitations: DeleteExpiredInvitationsUseCase,
    @Inject(ForgetOldOperationsUseCase)
    private readonly forgetOldOperations: ForgetOldOperationsUseCase,
    @Inject(TendNotificationsUseCase)
    private readonly tendNotifications: TendNotificationsUseCase,
    @Inject(ForgetResolvedSuggestionsUseCase)
    private readonly forgetResolvedSuggestions: ForgetResolvedSuggestionsUseCase,
  ) {}

  @Get('daily')
  @HttpCode(HttpStatus.NO_CONTENT)
  async runDaily(@Headers('authorization') authorization = ''): Promise<void> {
    const { cronSecret } = this.config;

    if (!cronSecret || !areEqual(authorization, `Bearer ${cronSecret}`)) {
      throw new UnauthorizedException();
    }

    await this.requeuePendingBooks.execute();
    await this.closeExpiredDemos.execute();
    await this.deleteExpiredInvitations.execute();
    await this.forgetOldOperations.execute();
    await this.tendNotifications.execute();
    await this.forgetResolvedSuggestions.execute();
  }
}

function areEqual(one: string, other: string): boolean {
  return timingSafeEqual(hash(one), hash(other));
}

function hash(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}
