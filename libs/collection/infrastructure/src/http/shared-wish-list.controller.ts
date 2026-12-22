import { Controller, Get, Header, Inject, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { LimitRequests } from '@owned/auth';
import { GetSharedWishListQuery, type SharedWishListView } from '@owned/collection-application';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type SharedWishListParams,
  SharedWishListParamsSchema,
  SharedWishListResponseSchema,
} from './wish-list-share.schemas';

export const SHARED_WISH_LIST_LIMIT = { max: 60, windowInSeconds: 60 };

@ApiTags('shared wish lists v1')
@Controller('v1/shared-wish-lists')
export class SharedWishListController {
  constructor(
    @Inject(GetSharedWishListQuery)
    private readonly getSharedList: GetSharedWishListQuery,
  ) {}

  @Get(':token')
  @LimitRequests({ name: 'shared-wish-lists', ...SHARED_WISH_LIST_LIMIT })
  @Header('Cache-Control', 'no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  @Header('Referrer-Policy', 'no-referrer')
  @ApiOperation({ summary: 'Shows the wish list behind a link, to anyone who has it' })
  @ApiParam({ name: 'token' })
  @ApiOkResponse({ schema: SharedWishListResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The link was never given, or no longer works' })
  @ApiTooManyRequestsResponse({ description: 'Too many lists asked for from the same place' })
  find(
    @Param(new SchemaValidationPipe(SharedWishListParamsSchema)) { token }: SharedWishListParams,
  ): Promise<SharedWishListView> {
    return this.getSharedList.execute({ token });
  }
}
