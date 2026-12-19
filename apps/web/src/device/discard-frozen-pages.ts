const RETRY_TIME_IN_MS = 200;

export function discardFrozenPages(opened: Promise<unknown>): void {
  if (!('BroadcastChannel' in globalThis)) {
    return;
  }

  const channel = new BroadcastChannel('owned:opening');
  const discard = () => channel.postMessage('opening');
  const retry = setInterval(discard, RETRY_TIME_IN_MS);

  channel.addEventListener('message', () => undefined);
  discard();
  opened.catch(console.error).finally(() => clearInterval(retry));
}
