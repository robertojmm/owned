import { useEffect, useMemo } from 'react';

import { useKeptShelves } from '../collection/api';
import { COVERS_PATH, servedCoverUrl } from './cover-url';
import { preloadCovers } from './preload-covers';

export const COVERS_CACHE = 'covers';
const START_DELAY_IN_MS = 3_000;

export function usePreloadedCovers(userId: string): void {
  const shelves = useKeptShelves(userId);
  const urls = useMemo(
    () =>
      [...(shelves?.owned ?? []), ...(shelves?.wanted ?? [])]
        .flatMap(({ coverUrl }) => servedCoverUrl(coverUrl) ?? [])
        .filter(url => url.startsWith(COVERS_PATH))
        .join('\n'),
    [shelves],
  );

  useEffect(() => {
    if (!urls || !navigator.serviceWorker?.controller || !('caches' in window)) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const cache = await caches.open(COVERS_CACHE);

      await preloadCovers(urls.split('\n'), {
        cache,
        fetch: url => fetch(url, { signal: controller.signal }),
        isOnline: () => navigator.onLine,
        signal: controller.signal,
      });
    }, START_DELAY_IN_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [urls]);
}
