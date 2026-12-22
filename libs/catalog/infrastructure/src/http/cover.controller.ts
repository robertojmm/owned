import { Controller, Get, Inject, Param, Res } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { LimitRequests } from '@owned/auth';
import { CoverNotFoundException, GetCoverQuery } from '@owned/catalog-application';

export const COVER_LIMIT = { max: 300, windowInSeconds: 60 };
const KEPT_FOR_A_YEAR = 'public, max-age=31536000, immutable';
const KEPT_FOR_A_DAY = 'public, max-age=86400';

interface CoverResponse {
  setHeader(name: string, value: string | number): unknown;
  end(body: Uint8Array): unknown;
}

@ApiTags('catalog v1')
@Controller('v1/covers')
export class CoverController {
  constructor(
    @Inject(GetCoverQuery)
    private readonly getCover: GetCoverQuery,
  ) {}

  @Get(':coverId')
  @LimitRequests({ name: 'covers', ...COVER_LIMIT })
  @ApiOperation({
    summary: 'Gives a cover of Open Library, from here, so that it can be kept close by',
  })
  @ApiParam({ name: 'coverId', description: 'The number Open Library gives the cover' })
  @ApiOkResponse({ description: 'The medium-sized image, for a year' })
  @ApiNotFoundResponse({ description: 'Open Library has no such cover' })
  @ApiServiceUnavailableResponse({ description: 'Open Library is not answering' })
  @ApiTooManyRequestsResponse({ description: 'Too many covers asked for from the same place' })
  async find(@Param('coverId') coverId: string, @Res() response: CoverResponse): Promise<void> {
    try {
      const { contentType, bytes } = await this.getCover.execute({ coverId });

      keepFor(response, KEPT_FOR_A_YEAR);
      response.setHeader('Content-Type', contentType);
      response.setHeader('Content-Length', bytes.length);
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.end(bytes);
    } catch (error) {
      keepFor(response, error instanceof CoverNotFoundException ? KEPT_FOR_A_DAY : 'no-store');
      throw error;
    }
  }
}

function keepFor(response: CoverResponse, cacheControl: string): void {
  response.setHeader('Cache-Control', cacheControl);
  response.setHeader('CDN-Cache-Control', cacheControl);
}
