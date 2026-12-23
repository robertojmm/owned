import { AppConfig } from '../app.config';
import { VERSION } from '../version';
import { EnvSchema } from './environment.schema';

export async function loadConfig(): Promise<AppConfig> {
  const env = EnvSchema.validate(process.env);

  return {
    environment: env.ENV,
    version: VERSION,
    backendUrl: getBackendUrl(env),
    secret: env.SECRET,
    redisUrl: env.REDIS_URL,
    databaseUrl: env.DATABASE_URL,
    isOnVercel: env.VERCEL !== undefined,
    cronSecret: env.CRON_SECRET,
    vapid:
      env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT
        ? {
            publicKey: env.VAPID_PUBLIC_KEY,
            privateKey: env.VAPID_PRIVATE_KEY,
            subject: env.VAPID_SUBJECT,
          }
        : undefined,
  };
}

function getBackendUrl(env: EnvSchema): string {
  if (env.BACKEND_URL) {
    return env.BACKEND_URL;
  }
  if (env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  throw new Error('BACKEND_URL is missing');
}
