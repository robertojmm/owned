import type { DynamicModule } from '@nestjs/common';

import { InMemoryTemporaryStore } from './in-memory-temporary-store';
import { RedisTemporaryStore } from './redis-temporary-store';
import { TemporaryStore } from './temporary-store';

export class TemporaryStoreModule {
  /** Without a Redis url, values are kept in memory. */
  static forRoot(
    config: { redisUrl?: string },
    module?: Partial<{ global: boolean }>,
  ): DynamicModule {
    return {
      module: TemporaryStoreModule,
      global: module?.global,
      providers: [
        {
          provide: TemporaryStore,
          useFactory: () =>
            config.redisUrl
              ? new RedisTemporaryStore(config.redisUrl)
              : new InMemoryTemporaryStore(),
        },
      ],
      exports: [TemporaryStore],
    };
  }
}
