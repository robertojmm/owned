export type PushLocale = 'es' | 'en';

export interface PushSubscription {
  endpoint: string;
  userId: string;
  p256dh: string;
  auth: string;
  locale: PushLocale;
}

export abstract class PushSubscriptions {
  abstract save(subscription: PushSubscription): Promise<void>;
  abstract remove(userId: string, endpoint: string): Promise<void>;
  abstract findFor(userId: string): Promise<PushSubscription[]>;
  abstract forget(endpoint: string): Promise<void>;
  abstract keepNewest(userId: string, count: number): Promise<void>;
}
