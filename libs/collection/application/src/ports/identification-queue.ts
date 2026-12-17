import type { Isbn } from '@owned/shared-kernel';

export abstract class IdentificationQueue {
  abstract request(
    isbns: readonly Isbn[],
    options: { delayInSeconds: number; attempt?: number },
  ): Promise<void>;
}
