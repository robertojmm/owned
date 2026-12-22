import { Controller, Get, Header, Inject, Param, UseGuards } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, LimitRequests, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import {
  GetPublicProfileQuery,
  GetYearInReviewQuery,
  type PublicProfileView,
  type YearInReviewView,
} from '@owned/reading-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type PublicProfileParams,
  PublicProfileParamsSchema,
  PublicProfileResponseSchema,
  type YearInReviewParams,
  YearInReviewParamsSchema,
  YearInReviewResponseSchema,
} from './reader-profile.schemas';

export const PUBLIC_PROFILE_LIMIT = { max: 60, windowInSeconds: 60 };

@ApiTags('readers v1')
@Controller('v1/readers')
@UseGuards(AuthGuard)
export class PublicProfileController {
  constructor(
    @Inject(GetPublicProfileQuery)
    private readonly getPublicProfile: GetPublicProfileQuery,
    @Inject(GetYearInReviewQuery)
    private readonly getYearInReview: GetYearInReviewQuery,
  ) {}

  @Get(':username')
  @LimitRequests({ name: 'readers', ...PUBLIC_PROFILE_LIMIT })
  @Header('Cache-Control', 'no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({ summary: 'Shows the profile of a reader who made it public' })
  @ApiParam({ name: 'username' })
  @ApiOkResponse({ schema: PublicProfileResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Nobody goes by that name, or their profile is private' })
  @ApiTooManyRequestsResponse({ description: 'Too many profiles asked for from the same place' })
  find(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(PublicProfileParamsSchema)) { username }: PublicProfileParams,
  ): Promise<PublicProfileView> {
    return this.getPublicProfile.execute({ viewerId: user.id, username });
  }

  @Get(':username/years/:year')
  @LimitRequests({ name: 'readers', ...PUBLIC_PROFILE_LIMIT })
  @Header('Cache-Control', 'no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @ApiOperation({ summary: 'Sums up the books a reader finished in a year' })
  @ApiParam({ name: 'username' })
  @ApiParam({ name: 'year', example: '2026' })
  @ApiOkResponse({ schema: YearInReviewResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Nobody goes by that name, or their profile is private' })
  @ApiTooManyRequestsResponse({ description: 'Too many profiles asked for from the same place' })
  findYear(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(YearInReviewParamsSchema)) {
      username,
      year,
    }: YearInReviewParams,
  ): Promise<YearInReviewView> {
    return this.getYearInReview.execute({ viewerId: user.id, username, year: Number(year) });
  }
}
