import { createHmac } from 'node:crypto';

/** Turns a key with an IP into one that does not reveal it, unless the secret is known. */
export function hashKey(secret: string, key: string): string {
  return createHmac('sha256', secret).update(key).digest('hex');
}
