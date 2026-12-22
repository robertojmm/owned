import { Body, Controller, Get, Inject, Put, UseGuards } from '@nestjs/common';
import {
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, refuseDemo, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import {
  ChangeReaderProfileUseCase,
  GetReaderProfileQuery,
  type ReaderProfileView,
} from '@owned/reading-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type ReaderProfileRequest,
  ReaderProfileRequestSchema,
  ReaderProfileResponseSchema,
} from './reader-profile.schemas';

@ApiTags('reading v1')
@Controller('v1/reading/profile')
@UseGuards(AuthGuard)
export class ReaderProfileController {
  constructor(
    @Inject(GetReaderProfileQuery)
    private readonly getProfile: GetReaderProfileQuery,
    @Inject(ChangeReaderProfileUseCase)
    private readonly changeProfile: ChangeReaderProfileUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Tells the avatar of the user, and whether others see the profile' })
  @ApiOkResponse({ schema: ReaderProfileResponseSchema.getSchema() as UnknownAny })
  find(@CurrentUser() user: SessionUser): Promise<ReaderProfileView> {
    return this.getProfile.execute({ userId: user.id });
  }

  @Put()
  @ApiOperation({ summary: 'Changes the avatar of the user, or who sees the profile' })
  @ApiBody({ schema: ReaderProfileRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: ReaderProfileResponseSchema.getSchema() as UnknownAny })
  @ApiUnprocessableEntityResponse({ description: 'The avatar cannot be drawn' })
  @ApiForbiddenResponse({ description: 'A demo account cannot make its profile public' })
  change(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(ReaderProfileRequestSchema)) profile: ReaderProfileRequest,
  ): Promise<ReaderProfileView> {
    if (profile.isPublic) {
      refuseDemo(user);
    }

    return this.changeProfile.execute({ ...profile, userId: user.id });
  }
}
