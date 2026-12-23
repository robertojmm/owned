import { getJson, putJson, remove } from '../api/client';
import { PUSH_PERMISSION_TIMEOUT_MS, PushStepError, pushStep } from './push-step';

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

export function isInstalledInSamsungInternet(): boolean {
  return /SamsungBrowser/.test(navigator.userAgent) && isStandalone();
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
  const registration = await pushStep('worker', () => navigator.serviceWorker.ready);
  const permission = await askPermission(registration);

  if (permission === 'denied') {
    return 'blocked';
  }

  const subscription = await pushStep(
    'subscribe',
    async () =>
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: fromBase64Url(publicKey),
      })),
    permission === 'granted' ? undefined : PUSH_PERMISSION_TIMEOUT_MS,
  ).catch(async (error: unknown) => {
    if (error instanceof PushStepError && error.reason === 'NotAllowedError') {
      return undefined;
    }
    throw error;
  });

  if (!subscription) {
    return Notification.permission === 'denied' ? 'blocked' : 'off';
  }

  const { endpoint, keys } = subscription.toJSON();

  await pushStep('server', () =>
    putJson('notifications/push/subscriptions', { endpoint, keys, locale }),
  );

  return 'on';
}

async function askPermission(
  registration: ServiceWorkerRegistration,
): Promise<NotificationPermission> {
  if (Notification.permission !== 'default') {
    return Notification.permission;
  }

  const known = await registration.pushManager
    .permissionState({ userVisibleOnly: true })
    .catch(() => 'prompt' as const);

  if (known !== 'prompt') {
    return known;
  }

  return pushStep(
    'permission',
    () =>
      new Promise<NotificationPermission>((resolve, reject) => {
        const answer = Notification.requestPermission(resolve);

        answer?.then(resolve, reject);
      }),
  ).catch(() => 'default' as const);
}

export async function showTestNotice(title: string, body: string): Promise<void> {
  const registration = await pushStep('worker', () => navigator.serviceWorker.ready);

  await pushStep('subscribe', () =>
    registration.showNotification(title, {
      body,
      tag: 'test',
      icon: '/icons/app-icon-192.png',
      data: { url: '/account' },
    }),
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
