export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

export function linkOf(token: string, origin = window.location.origin): string {
  return `${origin}/w/${token}`;
}

export async function shareLink(url: string, title: string): Promise<ShareResult> {
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;

  if (isTouch && navigator.share) {
    try {
      await navigator.share({ title, url });

      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);

    return 'copied';
  } catch {
    return 'failed';
  }
}
