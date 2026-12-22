import { ApiError, postJson } from '../api/client';

export type DemoProblem = 'busy' | 'full' | 'failed';

export async function startDemo(): Promise<void> {
  await postJson<{ expiresAt: string }>('demo', {});
}

export function demoProblemOf(error: unknown): DemoProblem {
  if (error instanceof ApiError && error.status === 429) {
    return 'busy';
  }

  return error instanceof ApiError && error.status === 503 ? 'full' : 'failed';
}
