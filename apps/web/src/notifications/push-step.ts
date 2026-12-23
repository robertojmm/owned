export type PushStep = 'permission' | 'worker' | 'subscribe' | 'server';

export const PUSH_PERMISSION_TIMEOUT_MS = 60_000;

export const PUSH_STEP_TIMEOUT_MS = 15_000;

export class PushStepError extends Error {
  constructor(
    readonly step: PushStep,
    readonly reason: string,
  ) {
    super(`${step}: ${reason}`);
  }
}

export function pushStep<T>(
  step: PushStep,
  work: () => Promise<T>,
  timeoutMs = PUSH_STEP_TIMEOUT_MS,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new PushStepError(step, 'timeout')), timeoutMs);

    Promise.resolve()
      .then(work)
      .then(
        value => {
          clearTimeout(timer);
          resolve(value);
        },
        (error: unknown) => {
          clearTimeout(timer);
          reject(new PushStepError(step, error instanceof Error ? error.name : 'unknown'));
        },
      );
  });
}
