import { Module } from '@nestjs/common';

import type { Database } from '@owned/database';
import { Clock } from '@owned/domain-driven-design-application';
import { KyselyUnitOfWork, KyselyUnitOfWorkModule } from '@owned/kysely-unit-of-work';
import { Notifier } from '@owned/notifications-application';
import {
  ActivityReader,
  DiscoverReadersQuery,
  Discovery,
  FollowReaderUseCase,
  Follows,
  GetFollowedActivityQuery,
  GetFollowStatusQuery,
  GetRecentActivityQuery,
  ListFollowsQuery,
  UnfollowReaderUseCase,
} from '@owned/social-application';
import { SystemClockModule } from '@owned/system-clock';

import { SocialController } from './http/social.controller';
import { KyselyActivityReader } from './persistence/kysely-activity-reader';
import { KyselyDiscovery } from './persistence/kysely-discovery';
import { KyselyFollows } from './persistence/kysely-follows';

const withFollows = (Handler: new (follows: Follows) => unknown) => ({
  provide: Handler,
  useFactory: (follows: Follows) => new Handler(follows),
  inject: [Follows],
});

const withActivity = (Handler: new (activity: ActivityReader, clock: Clock) => unknown) => ({
  provide: Handler,
  useFactory: (activity: ActivityReader, clock: Clock) => new Handler(activity, clock),
  inject: [ActivityReader, Clock],
});

@Module({
  imports: [KyselyUnitOfWorkModule, SystemClockModule],
  controllers: [SocialController],
  providers: [
    {
      provide: Follows,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyFollows(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: ActivityReader,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyActivityReader(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: Discovery,
      useFactory: (uow: KyselyUnitOfWork<Database>) => new KyselyDiscovery(uow),
      inject: [KyselyUnitOfWork],
    },
    {
      provide: DiscoverReadersQuery,
      useFactory: (discovery: Discovery) => new DiscoverReadersQuery(discovery),
      inject: [Discovery],
    },
    {
      provide: FollowReaderUseCase,
      useFactory: (follows: Follows, notifier: Notifier) =>
        new FollowReaderUseCase(follows, notifier),
      inject: [Follows, Notifier],
    },
    {
      provide: UnfollowReaderUseCase,
      useFactory: (follows: Follows, notifier: Notifier) =>
        new UnfollowReaderUseCase(follows, notifier),
      inject: [Follows, Notifier],
    },
    withFollows(GetFollowStatusQuery),
    withFollows(ListFollowsQuery),
    withActivity(GetFollowedActivityQuery),
    withActivity(GetRecentActivityQuery),
  ],
})
export class SocialModule {}
