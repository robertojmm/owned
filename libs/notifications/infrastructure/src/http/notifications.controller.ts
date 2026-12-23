import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import {
  AuthGuard,
  CurrentUser,
  LimitRequests,
  NotInDemoGuard,
  type SessionUser,
} from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import {
  CountUnreadNotificationsQuery,
  ListNotificationsQuery,
  MarkNotificationsReadUseCase,
  type NotificationsView,
  PushSender,
  SubscribeToPushUseCase,
  UnsubscribeFromPushUseCase,
} from '@owned/notifications-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  NotificationsResponseSchema,
  PushConfigResponseSchema,
  type PushSubscriptionRequest,
  PushSubscriptionRequestSchema,
  type PushUnsubscriptionRequest,
  PushUnsubscriptionRequestSchema,
  UnreadCountResponseSchema,
} from './notifications.schemas';

export const PUSH_SUBSCRIPTION_LIMIT = { max: 20, windowInSeconds: 3600 };

@ApiTags('notifications v1')
@Controller('v1/notifications')
@UseGuards(AuthGuard, NotInDemoGuard)
export class NotificationsController {
  constructor(
    @Inject(ListNotificationsQuery) private readonly listNotifications: ListNotificationsQuery,
    @Inject(CountUnreadNotificationsQuery)
    private readonly countUnread: CountUnreadNotificationsQuery,
    @Inject(MarkNotificationsReadUseCase) private readonly markRead: MarkNotificationsReadUseCase,
    @Inject(SubscribeToPushUseCase) private readonly subscribe: SubscribeToPushUseCase,
    @Inject(UnsubscribeFromPushUseCase) private readonly unsubscribe: UnsubscribeFromPushUseCase,
    @Inject(PushSender) private readonly sender: PushSender,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lists the notifications of the reader' })
  @ApiOkResponse({ schema: NotificationsResponseSchema.getSchema() as UnknownAny })
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  list(@CurrentUser() user: SessionUser): Promise<NotificationsView> {
    return this.listNotifications.execute({ userId: user.id });
  }

  @Get('unread')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Counts the notifications not read yet' })
  @ApiOkResponse({ schema: UnreadCountResponseSchema.getSchema() as UnknownAny })
  unread(@CurrentUser() user: SessionUser): Promise<{ count: number }> {
    return this.countUnread.execute({ userId: user.id });
  }

  @Post('read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Marks every notification as read' })
  @ApiNoContentResponse()
  read(@CurrentUser() user: SessionUser): Promise<void> {
    return this.markRead.execute({ userId: user.id });
  }

  @Get('push')
  @ApiOperation({ summary: 'Tells the key to subscribe a device to push notifications with' })
  @ApiOkResponse({ schema: PushConfigResponseSchema.getSchema() as UnknownAny })
  push(): { publicKey?: string } {
    const { publicKey } = this.sender;

    return publicKey ? { publicKey } : {};
  }

  @Put('push/subscriptions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @LimitRequests({ name: 'push-subscriptions', ...PUSH_SUBSCRIPTION_LIMIT })
  @ApiOperation({ summary: 'Sends the notifications of the reader to this device too' })
  @ApiBody({ schema: PushSubscriptionRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiTooManyRequestsResponse({ description: 'Too many devices subscribed from the same place' })
  subscribeDevice(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(PushSubscriptionRequestSchema))
    { endpoint, keys, locale }: PushSubscriptionRequest,
  ): Promise<void> {
    return this.subscribe.execute({ userId: user.id, endpoint, ...keys, locale });
  }

  @Delete('push/subscriptions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Stops sending notifications to this device' })
  @ApiBody({ schema: PushUnsubscriptionRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  unsubscribeDevice(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(PushUnsubscriptionRequestSchema))
    { endpoint }: PushUnsubscriptionRequest,
  ): Promise<void> {
    return this.unsubscribe.execute({ userId: user.id, endpoint });
  }
}
