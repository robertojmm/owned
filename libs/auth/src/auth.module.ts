import { DynamicModule } from '@nestjs/common';
import type { Kysely } from 'kysely';

import { DATABASE_CONNECTION, Database } from '@owned/database';
import { TemporaryStore } from '@owned/temporary-store';

import { createAuth } from './auth';
import { AUTH } from './auth.constants';
import { AuthGuard, PermissionGuard } from './guards';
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
    const Guards = [AuthGuard, PermissionGuard];

    return {
      module: AuthModule,
      global: module?.global,
      providers: [
        ...Guards,

        {
          provide: AUTH,
          useFactory(db: Kysely<Database>, store: TemporaryStore) {
            return createAuth({
              db,
              secret: config.secret,
              url: config.url,
              signUpLimiter: new SignUpLimiter(store, config.secret),
              rateLimitStorage: new HashedRateLimitStorage(store, config.secret),
            });
          },
          inject: [DATABASE_CONNECTION, TemporaryStore],
        },
      ],
      exports: [AUTH],
    };
  }
}
