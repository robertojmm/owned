import { Controller, Header, Inject, Post, Res } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { StartDemoUseCase } from '@owned/account-application';
import { LimitRequests } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';

import { DemoResponseSchema } from './account.schemas';

export const DEMO_LIMIT = { max: 5, windowInSeconds: 60 * 60 };

interface CookieResponse {
  append(name: string, value: string[]): void;
}

@ApiTags('demo v1')
@Controller('v1/demo')
export class DemoController {
  constructor(
    @Inject(StartDemoUseCase)
    private readonly startDemo: StartDemoUseCase,
  ) {}

  @Post()
  @LimitRequests({ name: 'demos', ...DEMO_LIMIT })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Opens a demo account with books in it, signed in, which is removed a day later',
  })
  @ApiCreatedResponse({ schema: DemoResponseSchema.getSchema() as UnknownAny })
  @ApiTooManyRequestsResponse({ description: 'Too many demos opened from the same place' })
  @ApiServiceUnavailableResponse({ description: 'Too many demos open at the moment' })
  async start(
    @Res({ passthrough: true }) response: CookieResponse,
  ): Promise<{ expiresAt: string }> {
    const { cookies, expiresAt } = await this.startDemo.execute();

    response.append('Set-Cookie', cookies);

    return { expiresAt: expiresAt.toISOString() };
  }
}
