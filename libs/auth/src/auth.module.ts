import { DynamicModule } from '@nestjs/common';
import type { Kysely } from 'kysely';

import { DATABASE_CONNECTION, Database } from '@owned/database';
import { TemporaryStore } from '@owned/temporary-store';

import { createAuth } from './auth';
import { AUTH } from './auth.constants';
import { AuthGuard, PermissionGuard, RequestLimitGuard } from './guards';
import { HashedRateLimitStorage } from './hashed-rate-limit-storage';
import { SignUpLimiter } from './sign-up-limiter';

export class AuthModule {
  static forRoot(
    config: {
      secret: string;
      url: string;
    },
    module?: Partial<{ global: boolean }>,
  ): DynamicModule {
    const Guards = [AuthGuard, PermissionGuard, RequestLimitGuard];

    return {
      module: AuthModule,
      global: module?.global,
      providers: [
        ...Guards,
        {
          provide: HashedRateLimitStorage,
          useFactory: (store: TemporaryStore) => new HashedRateLimitStorage(store, config.secret),
          inject: [TemporaryStore],
        },
        {
          provide: AUTH,
          useFactory(
            db: Kysely<Database>,
            store: TemporaryStore,
            rateLimitStorage: HashedRateLimitStorage,
          ) {
            return createAuth({
              db,
              secret: config.secret,
              url: config.url,
              signUpLimiter: new SignUpLimiter(store, config.secret),
              rateLimitStorage,
            });
          },
          inject: [DATABASE_CONNECTION, TemporaryStore, HashedRateLimitStorage],
        },
      ],
      exports: [AUTH, HashedRateLimitStorage],
    };
  }
}
