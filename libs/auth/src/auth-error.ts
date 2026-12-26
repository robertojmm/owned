import { APIError } from 'better-auth/api';

import type { Nullish } from '@owned/custom-types';

export function codeOfAuthError(error: unknown): Nullish<string> {
  return error instanceof APIError ? error.body?.code : undefined;
}
