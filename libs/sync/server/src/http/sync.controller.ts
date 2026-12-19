import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { AuthGuard, CurrentUser, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import { PullEntriesQuery, type PulledEntries } from '../queries/pull-entries.query';
import {
  type PushedOperations,
  PushOperationsUseCase,
} from '../use-cases/push-operations.use-case';
import {
  type PullRequest,
  PullRequestSchema,
  PullResponseSchema,
  type PushRequest,
  PushRequestSchema,
  PushResponseSchema,
} from './sync.schemas';

@ApiTags('sync v1')
@Controller('v1/sync')
@UseGuards(AuthGuard)
export class SyncController {
  constructor(
    @Inject(PushOperationsUseCase)
    private readonly pushOperations: PushOperationsUseCase,
    @Inject(PullEntriesQuery)
    private readonly pullEntries: PullEntriesQuery,
  ) {}

  @Post('push')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sends the changes made on a device. Sending one again is harmless' })
  @ApiBody({ schema: PushRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: PushResponseSchema.getSchema() as UnknownAny })
  push(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(PushRequestSchema)) { operations }: PushRequest,
  ): Promise<PushedOperations> {
    return this.pushOperations.execute({ userId: user.id, operations });
  }

  @Get('pull')
  @ApiOperation({
    summary: 'Gives the entries and readings changed since a cursor, removed ones included',
  })
  @ApiQuery({ name: 'since', required: false, example: '0' })
  @ApiOkResponse({ schema: PullResponseSchema.getSchema() as UnknownAny })
  pull(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(PullRequestSchema)) { since }: PullRequest,
  ): Promise<PulledEntries> {
    return this.pullEntries.execute({ userId: user.id, since: Number(since ?? 0) });
  }
}
