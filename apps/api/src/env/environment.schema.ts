import { Type } from '@sinclair/typebox';

import { GetSchema, Schema } from '@owned/schema';

const WellKnownSchemas = {
  NonEmptyString: Type.String({ minLength: 1 }),
};

export const EnvSchema = Schema.create(Type =>
  Type.Object({
    // environment
    ENV: Type.Union([Type.Literal('dev'), Type.Literal('staging'), Type.Literal('prod')]),

    // app
    BACKEND_URL: Type.Optional(WellKnownSchemas.NonEmptyString),
    VERCEL: Type.Optional(WellKnownSchemas.NonEmptyString),
    VERCEL_PROJECT_PRODUCTION_URL: Type.Optional(WellKnownSchemas.NonEmptyString),
    CRON_SECRET: Type.Optional(WellKnownSchemas.NonEmptyString),
    SECRET: WellKnownSchemas.NonEmptyString,

    // database
    DATABASE_URL: WellKnownSchemas.NonEmptyString,

    // redis
    REDIS_URL: Type.Optional(WellKnownSchemas.NonEmptyString),

    // push notifications
    VAPID_PUBLIC_KEY: Type.Optional(WellKnownSchemas.NonEmptyString),
    VAPID_PRIVATE_KEY: Type.Optional(WellKnownSchemas.NonEmptyString),
    VAPID_SUBJECT: Type.Optional(WellKnownSchemas.NonEmptyString),
  }),
);

export type EnvSchema = GetSchema<typeof EnvSchema>;
