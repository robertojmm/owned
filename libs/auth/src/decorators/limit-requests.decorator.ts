import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';

import { REQUEST_LIMIT_KEY } from '../auth.constants';
import { RequestLimitGuard } from '../guards/request-limit.guard';

export interface RequestLimit {
  name: string;
  max: number;
  windowInSeconds: number;
}

export const LimitRequests = (limit: RequestLimit) =>
  applyDecorators(SetMetadata(REQUEST_LIMIT_KEY, limit), UseGuards(RequestLimitGuard));
