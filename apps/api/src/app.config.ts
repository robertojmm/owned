export interface AppConfig {
  environment: 'dev' | 'staging' | 'prod';
  version: string;
  backendUrl: string;
  secret: string;
  redisUrl?: string;
  databaseUrl: string;
}

export const APP_CONFIG = Symbol('App Config');
