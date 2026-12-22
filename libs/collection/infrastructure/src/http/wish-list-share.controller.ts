import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, NotInDemoGuard, type SessionUser } from '@owned/auth';
import {
  GetWishListShareQuery,
  ShareWishListUseCase,
  StopSharingWishListUseCase,
  type WishListShareView,
} from '@owned/collection-application';
import type { UnknownAny } from '@owned/custom-types';

import { WishListShareResponseSchema } from './wish-list-share.schemas';

@ApiTags('collection v1')
@Controller('v1/collection/wish-list-share')
@UseGuards(AuthGuard)
export class WishListShareController {
  constructor(
    @Inject(GetWishListShareQuery)
    private readonly getShare: GetWishListShareQuery,
    @Inject(ShareWishListUseCase)
    private readonly share: ShareWishListUseCase,
    @Inject(StopSharingWishListUseCase)
    private readonly stopSharing: StopSharingWishListUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Tells whether the wish list is shared, and by which link' })
  @ApiOkResponse({ schema: WishListShareResponseSchema.getSchema() as UnknownAny })
  find(@CurrentUser() user: SessionUser): Promise<WishListShareView> {
    return this.getShare.execute({ userId: user.id });
  }

  @UseGuards(NotInDemoGuard)
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  @Post()
  @ApiOperation({
    summary: 'Shares the wish list by a new link, which replaces the one it had, if any',
  })
  @ApiCreatedResponse({ schema: WishListShareResponseSchema.getSchema() as UnknownAny })
  create(@CurrentUser() user: SessionUser): Promise<WishListShareView> {
    return this.share.execute({ userId: user.id });
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Stops sharing the wish list: its link no longer works' })
  @ApiNoContentResponse({ description: 'It is no longer shared, if it ever was' })
  remove(@CurrentUser() user: SessionUser): Promise<void> {
    return this.stopSharing.execute({ userId: user.id });
  }
}
