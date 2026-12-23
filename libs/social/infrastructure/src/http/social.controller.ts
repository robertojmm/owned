import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  AuthGuard,
  CurrentUser,
  LimitRequests,
  NotInDemoGuard,
  type SessionUser,
} from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';
import {
  type ActivityItem,
  type ActivityPageView,
  DiscoverReadersQuery,
  type DiscoveryView,
  FollowReaderUseCase,
  type FollowStatusView,
  type FollowsView,
  GetFollowedActivityQuery,
  GetFollowStatusQuery,
  GetRecentActivityQuery,
  ListFollowsQuery,
  UnfollowReaderUseCase,
} from '@owned/social-application';

import {
  ActivityPageResponseSchema,
  type ActivityQuery,
  ActivityQuerySchema,
  DiscoveryResponseSchema,
  FollowStatusResponseSchema,
  FollowsResponseSchema,
  type ReaderParams,
  ReaderParamsSchema,
  RecentActivityResponseSchema,
} from './social.schemas';

export const FOLLOW_LIMIT = { max: 60, windowInSeconds: 60 };
export const ACTIVITY_LIMIT = { max: 120, windowInSeconds: 60 };

@ApiTags('social v1')
@Controller('v1/social')
@UseGuards(AuthGuard)
export class SocialController {
  constructor(
    @Inject(FollowReaderUseCase) private readonly followReader: FollowReaderUseCase,
    @Inject(UnfollowReaderUseCase) private readonly unfollowReader: UnfollowReaderUseCase,
    @Inject(GetFollowStatusQuery) private readonly getFollowStatus: GetFollowStatusQuery,
    @Inject(ListFollowsQuery) private readonly listFollows: ListFollowsQuery,
    @Inject(GetFollowedActivityQuery)
    private readonly getFollowedActivity: GetFollowedActivityQuery,
    @Inject(GetRecentActivityQuery) private readonly getRecentActivity: GetRecentActivityQuery,
    @Inject(DiscoverReadersQuery) private readonly discoverReaders: DiscoverReadersQuery,
  ) {}

  @Get('readers/:username/follow')
  @Header('Cache-Control', 'no-store')
  @LimitRequests({ name: 'follows', ...ACTIVITY_LIMIT })
  @ApiOperation({ summary: 'Tells how many follow a reader, how many they follow, and if you do' })
  @ApiOkResponse({ schema: FollowStatusResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Nobody goes by that name, or their profile is private' })
  status(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { username }: ReaderParams,
  ): Promise<FollowStatusView> {
    return this.getFollowStatus.execute({ viewerId: user.id, username });
  }

  @Put('readers/:username/follow')
  @UseGuards(NotInDemoGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @LimitRequests({ name: 'follow', ...FOLLOW_LIMIT })
  @ApiOperation({ summary: 'Follows a reader with a public profile' })
  @ApiNoContentResponse({ description: 'Followed, or already was' })
  @ApiNotFoundResponse({ description: 'Nobody goes by that name, or their profile is private' })
  @ApiUnprocessableEntityResponse({ description: 'It is oneself, or too many readers followed' })
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  @ApiTooManyRequestsResponse({ description: 'Too many changes in a row' })
  follow(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { username }: ReaderParams,
  ): Promise<void> {
    return this.followReader.execute({ followerId: user.id, username });
  }

  @Delete('readers/:username/follow')
  @UseGuards(NotInDemoGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @LimitRequests({ name: 'follow', ...FOLLOW_LIMIT })
  @ApiOperation({ summary: 'Stops following a reader' })
  @ApiNoContentResponse({ description: 'Not followed any more, or never was' })
  @ApiNotFoundResponse({ description: 'Nobody goes by that name' })
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  unfollow(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { username }: ReaderParams,
  ): Promise<void> {
    return this.unfollowReader.execute({ followerId: user.id, username });
  }

  @Get('follows')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lists who you follow and who follows you' })
  @ApiOkResponse({ schema: FollowsResponseSchema.getSchema() as UnknownAny })
  follows(@CurrentUser() user: SessionUser): Promise<FollowsView> {
    return this.listFollows.execute({ userId: user.id });
  }

  @Get('activity/followed')
  @Header('Cache-Control', 'no-store')
  @LimitRequests({ name: 'activity', ...ACTIVITY_LIMIT })
  @ApiOperation({ summary: 'What the readers you follow started, finished, rated and reviewed' })
  @ApiOkResponse({ schema: ActivityPageResponseSchema.getSchema() as UnknownAny })
  followed(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(ActivityQuerySchema)) { before }: ActivityQuery,
  ): Promise<ActivityPageView> {
    return this.getFollowedActivity.execute({
      viewerId: user.id,
      ...(before && { before: new Date(before) }),
    });
  }

  @Get('activity/recent')
  @Header('Cache-Control', 'no-store')
  @LimitRequests({ name: 'activity', ...ACTIVITY_LIMIT })
  @ApiOperation({ summary: 'The latest of a few public readers you do not follow' })
  @ApiOkResponse({ schema: RecentActivityResponseSchema.getSchema() as UnknownAny })
  recent(@CurrentUser() user: SessionUser): Promise<ActivityItem[]> {
    return this.getRecentActivity.execute({ viewerId: user.id });
  }

  @Get('discover')
  @Header('Cache-Control', 'no-store')
  @LimitRequests({ name: 'activity', ...ACTIVITY_LIMIT })
  @ApiOperation({ summary: 'Readers who rate alike, and books they and those followed liked' })
  @ApiOkResponse({ schema: DiscoveryResponseSchema.getSchema() as UnknownAny })
  discover(@CurrentUser() user: SessionUser): Promise<DiscoveryView> {
    return this.discoverReaders.execute({ viewerId: user.id });
  }
}
