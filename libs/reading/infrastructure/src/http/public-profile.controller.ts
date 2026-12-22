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
import { GetPublicProfileQuery, type PublicProfileView } from '@owned/reading-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type PublicProfileParams,
  PublicProfileParamsSchema,
  PublicProfileResponseSchema,
} from './reader-profile.schemas';

export const PUBLIC_PROFILE_LIMIT = { max: 60, windowInSeconds: 60 };

@ApiTags('readers v1')
@Controller('v1/readers')
@UseGuards(AuthGuard)
export class PublicProfileController {
  constructor(
    @Inject(GetPublicProfileQuery)
    private readonly getPublicProfile: GetPublicProfileQuery,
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
}
