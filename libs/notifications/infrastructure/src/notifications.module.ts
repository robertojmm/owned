import { type DynamicModule, Module } from '@nestjs/common';

import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { JobQueue } from '@owned/job-queue';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import {
  CountUnreadNotificationsQuery,
  InboxNotifier,
  ListNotificationsQuery,
  MarkNotificationsReadUseCase,
  NotificationInbox,
  Notifier,
  PushRequests,
  PushSender,
  PushSubscriptions,
  ReachedGoals,
  SendPushUseCase,
  SubscribeToPushUseCase,
  TendNotificationsUseCase,
  UnsubscribeFromPushUseCase,
} from '@owned/notifications-application';
import { SystemClockModule } from '@owned/system-clock';

import { JobPushRequests } from './adapters/job-push-requests';
import { type VapidConfig, WebPushSender } from './adapters/web-push-sender';
import { NotificationsController } from './http/notifications.controller';
import { SendPushJob } from './jobs/send-push.job';
import { KyselyNotificationInbox } from './persistence/kysely-notification-inbox';
import { KyselyPushSubscriptions } from './persistence/kysely-push-subscriptions';
import { KyselyReachedGoals } from './persistence/kysely-reached-goals';

export interface NotificationsConfig {
  vapid?: VapidConfig;
}

type Reading = new (
  inbox: NotificationInbox,
  goals: ReachedGoals,
  notifier: InboxNotifier,
  clock: Clock,
) => unknown;

const withGoals = (Handler: Reading) => ({
  provide: Handler,
  useFactory: (
    inbox: NotificationInbox,
    goals: ReachedGoals,
    notifier: InboxNotifier,
    clock: Clock,
  ) => new Handler(inbox, goals, notifier, clock),
  inject: [NotificationInbox, ReachedGoals, InboxNotifier, Clock],
});

@Module({})
export class NotificationsModule {
  static forRoot(
    config: NotificationsConfig,
    module?: Partial<{ global: boolean }>,
  ): DynamicModule {
    return {
      module: NotificationsModule,
      global: module?.global,
      imports: [KyselyUnitOfWorkModule, SystemClockModule],
      controllers: [NotificationsController],
      providers: [
        {
          provide: NotificationInbox,
          useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyNotificationInbox(uow),
          inject: [KyselyUnitOfWork],
        },
        {
          provide: PushSubscriptions,
          useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyPushSubscriptions(uow),
          inject: [KyselyUnitOfWork],
        },
        {
          provide: ReachedGoals,
          useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyReachedGoals(uow),
          inject: [KyselyUnitOfWork],
        },
        { provide: PushSender, useFactory: () => new WebPushSender(config.vapid) },
        {
          provide: PushRequests,
          useFactory: (jobs: JobQueue) => new JobPushRequests(jobs),
          inject: [JobQueue],
        },
        {
          provide: InboxNotifier,
          useFactory: (inbox: NotificationInbox, pushes: PushRequests) =>
            new InboxNotifier(inbox, pushes),
          inject: [NotificationInbox, PushRequests],
        },
        { provide: Notifier, useExisting: InboxNotifier },
        withGoals(ListNotificationsQuery),
        withGoals(CountUnreadNotificationsQuery),
        withGoals(TendNotificationsUseCase),
        {
          provide: MarkNotificationsReadUseCase,
          useFactory: (inbox: NotificationInbox) => new MarkNotificationsReadUseCase(inbox),
          inject: [NotificationInbox],
        },
        {
          provide: SubscribeToPushUseCase,
          useFactory: (subscriptions: PushSubscriptions) =>
            new SubscribeToPushUseCase(subscriptions),
          inject: [PushSubscriptions],
        },
        {
          provide: UnsubscribeFromPushUseCase,
          useFactory: (subscriptions: PushSubscriptions) =>
            new UnsubscribeFromPushUseCase(subscriptions),
          inject: [PushSubscriptions],
        },
        {
          provide: SendPushUseCase,
          useFactory: (
            inbox: NotificationInbox,
            subscriptions: PushSubscriptions,
            sender: PushSender,
          ) => new SendPushUseCase(inbox, subscriptions, sender),
          inject: [NotificationInbox, PushSubscriptions, PushSender],
        },
        SendPushJob,
      ],
      exports: [Notifier, TendNotificationsUseCase, PushSender],
    };
  }
}
