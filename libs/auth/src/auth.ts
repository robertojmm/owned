import { randomUUID } from 'node:crypto';
import { APIError, type Auth as BetterAuth, type BetterAuthOptions, betterAuth } from 'better-auth';
import { createAuthMiddleware, getIP } from 'better-auth/api';
import { type AccessControl, admin, openAPI, username } from 'better-auth/plugins';
import type { Kysely } from 'kysely';

import type { Nullish } from '@owned/custom-types';
import { Database } from '@owned/database';

import type { HashedRateLimitStorage } from './hashed-rate-limit-storage';
import { roles } from './roles';
import type { SignUpLimiter } from './sign-up-limiter';
import { accessControl } from './statements';

const ONE_DAY = 60 * 60 * 24;
/** Reserved for addresses that do not exist (RFC 2606). */
const NO_EMAIL_DOMAIN = 'no-email.invalid';
const SIGN_UP_PATH = '/sign-up/email';
const DELETE_USER_PATH = '/delete-user';
const CHANGE_PASSWORD_PATH = '/change-password';

type AppAdminOptions = {
  defaultRole: 'reader';
  adminRoles: string[];
  ac: AccessControl;
  roles: typeof roles;
};

const adminPlugin: ReturnType<typeof admin<AppAdminOptions>> = admin<AppAdminOptions>({
  defaultRole: 'reader',
  adminRoles: ['admin'],
  ac: accessControl,
  roles,
});

const openApiPlugin = openAPI();

// Letters, digits and underscores. Unique whatever their case, though shown as typed.
const usernamePlugin: ReturnType<typeof username> = username({
  minUsernameLength: 3,
  maxUsernameLength: 20,
  usernameValidator: name => /^[a-zA-Z0-9_]+$/.test(name),
});

type AuthOptions = Omit<BetterAuthOptions, 'plugins'> & {
  plugins: [typeof adminPlugin, typeof openApiPlugin, typeof usernamePlugin];
};

export function createAuth({
  db,
  secret,
  url,
  signUpLimiter,
  rateLimitStorage,
}: {
  db: Kysely<Database>;
  secret: string;
  url: string;
  signUpLimiter: SignUpLimiter;
  rateLimitStorage: HashedRateLimitStorage;
}): BetterAuth<AuthOptions> {
  const options: AuthOptions = {
    database: { db, type: 'postgres', casing: 'snake' },
    secret,
    baseURL: url,
    emailAndPassword: { enabled: true, disableSignUp: false, minPasswordLength: 8 },
    disabledPaths: [SIGN_UP_PATH],
    // Only on production, as Better Auth does by default. Kept in Redis: functions share nothing.
    rateLimit: { customStorage: rateLimitStorage },
    advanced: {
      // Set by Vercel, which overwrites whatever the client sends.
      ipAddress: { ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'] },
      database: {
        joins: true,
        // Not 'uuid': it expects the database to generate ids, which our text columns do not.
        generateId: () => randomUUID(),
        // It would run before our migrations, and fail for good on an empty database.
        validateSchema: false,
      },
    },
    plugins: [adminPlugin, openApiPlugin, usernamePlugin],

    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async user => {
          if ('role' in user && user.role === 'admin') {
            throw new APIError('FORBIDDEN', {
              code: 'ADMINS_CANNOT_BE_DELETED',
              message: 'An administrator cannot delete their own account',
            });
          }
        },
      },
    },

    session: {
      expiresIn: 7 * ONE_DAY,
      updateAge: ONE_DAY,
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },

    databaseHooks: {
      session: {
        create: {
          // We keep neither where nor from what each session started: only what it is needed for.
          before: async session => ({ data: { ...session, ipAddress: null, userAgent: null } }),
        },
      },
    },

    hooks: {
      before: createAuthMiddleware(async context => {
        if (context.path === DELETE_USER_PATH && !context.body?.password) {
          throw new APIError('BAD_REQUEST', {
            code: 'PASSWORD_REQUIRED',
            message: 'The password is needed to delete the account',
          });
        }

        if (context.path === CHANGE_PASSWORD_PATH) {
          return { context: { body: { ...context.body, revokeOtherSessions: true } } };
        }

        if (context.path !== SIGN_UP_PATH) {
          return;
        }

        if (!(await signUpLimiter.canSignUp(clientIp(context)))) {
          throw new APIError('TOO_MANY_REQUESTS', {
            code: 'TOO_MANY_SIGN_UPS',
            message: 'Too many accounts have been created from this network today',
          });
        }

        // We do not ask for emails, nor keep any: Better Auth still needs one, unique, for each user.
        return {
          context: { body: { ...context.body, email: `${randomUUID()}@${NO_EMAIL_DOMAIN}` } },
        };
      }),
      after: createAuthMiddleware(async context => {
        if (context.path === SIGN_UP_PATH && context.context.newSession) {
          await signUpLimiter.recordSignUp(clientIp(context));
        }
      }),
    },
  };

  return betterAuth(options);
}

function clientIp(context: {
  request?: Request;
  headers?: Headers;
  context: { options: BetterAuthOptions };
}): Nullish<string> {
  const source = context.request ?? context.headers;

  return (source && getIP(source, context.context.options)) || undefined;
}

export type Auth = ReturnType<typeof createAuth>;
export type UserHasPermission = Auth['api']['userHasPermission'];

type _Session = Auth['$Infer']['Session'];
type _SessionUser = _Session['user'];

export type SessionUser = _SessionUser & {
  // Custom user data we want to store here
};
export type Session = Omit<_Session, 'user'> & {
  user: SessionUser;
};
