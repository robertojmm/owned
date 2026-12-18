import { useSyncExternalStore } from 'react';

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

const listeners = new Set<() => void>();
let installPrompt: InstallPromptEvent | null = null;
let isInstalled = false;

function change(update: () => void) {
  update();
  for (const listener of listeners) {
    listener();
  }
}

export function listenForInstall(): void {
  isInstalled =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true);

  if (isInstalled) {
    navigator.storage?.persist?.().catch(() => undefined);
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    change(() => {
      installPrompt = event as InstallPromptEvent;
    });
  });
  window.addEventListener('appinstalled', () =>
    change(() => {
      installPrompt = null;
      isInstalled = true;
    }),
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

export function useInstall() {
  const prompt = useSyncExternalStore(subscribe, () => installPrompt);
  const isDone = useSyncExternalStore(subscribe, () => isInstalled);

  return {
    isInstalled: isDone,
    install: prompt
      ? async () => {
          change(() => {
            installPrompt = null;
          });
          await prompt.prompt();
        }
      : undefined,
  };
}

export function isAppleMobile(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
  );
}
