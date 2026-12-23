export interface AppConfig {
  environment: 'dev' | 'staging' | 'prod';
  version: string;
  backendUrl: string;
  secret: string;
  redisUrl?: string;
  databaseUrl: string;
  isOnVercel: boolean;
  cronSecret?: string;
  vapid?: { publicKey: string; privateKey: string; subject: string };
}

export const APP_CONFIG = Symbol('App Config');
