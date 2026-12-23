import { getJson, putJson, remove } from '../api/client';
import { PUSH_PERMISSION_TIMEOUT_MS, pushStep } from './push-step';

export type PushState = 'unsupported' | 'needsInstall' | 'off' | 'on' | 'blocked';

function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
  );
}

function isSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();

  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function pushState(): Promise<PushState> {
  if (!isSupported()) {
    return isIos() && !isStandalone() ? 'needsInstall' : 'unsupported';
  }
  if (Notification.permission === 'denied') {
    return 'blocked';
  }

  return Notification.permission === 'granted' && (await currentSubscription()) ? 'on' : 'off';
}

export async function pushKey(): Promise<string | undefined> {
  return (await getJson<{ publicKey?: string }>('notifications/push')).publicKey;
}

export async function turnPushOn(publicKey: string, locale: 'es' | 'en'): Promise<PushState> {
  if ((await askPermission()) !== 'granted') {
    return Notification.permission === 'denied' ? 'blocked' : 'off';
  }

  const registration = await pushStep('worker', () => navigator.serviceWorker.ready);
  const subscription = await pushStep(
    'subscribe',
    async () =>
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: fromBase64Url(publicKey),
      })),
  );
  const { endpoint, keys } = subscription.toJSON();

  await pushStep('server', () =>
    putJson('notifications/push/subscriptions', { endpoint, keys, locale }),
  );

  return 'on';
}

function askPermission(): Promise<NotificationPermission> {
  if (Notification.permission !== 'default') {
    return Promise.resolve(Notification.permission);
  }

  return pushStep(
    'permission',
    () =>
      new Promise<NotificationPermission>((resolve, reject) => {
        const answer = Notification.requestPermission(resolve);

        answer?.then(resolve, reject);
      }),
    PUSH_PERMISSION_TIMEOUT_MS,
  );
}

export async function turnPushOff(): Promise<PushState> {
  const subscription = await pushStep('worker', currentSubscription);

  if (subscription) {
    await pushStep('server', () =>
      remove('notifications/push/subscriptions', { endpoint: subscription.endpoint }),
    );
    await pushStep('subscribe', () => subscription.unsubscribe());
  }

  return 'off';
}

export async function forgetPushOnThisDevice(): Promise<void> {
  if (isSupported()) {
    await turnPushOff();
  }
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const bytes = atob(base64);

  return Uint8Array.from(bytes, char => char.charCodeAt(0));
}
