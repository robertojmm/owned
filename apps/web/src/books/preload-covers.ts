const PARALLEL_REQUESTS = 2;

export interface CoverPreloading {
  cache: Pick<Cache, 'match'>;
  fetch: (url: string) => Promise<Response>;
  isOnline: () => boolean;
  signal: AbortSignal;
}

export async function preloadCovers(
  urls: readonly string[],
  { cache, fetch, isOnline, signal }: CoverPreloading,
): Promise<number> {
  const waiting = [...new Set(urls)];
  let loaded = 0;
  let hasFailed = false;

  const next = async (): Promise<void> => {
    for (let url = waiting.shift(); url; url = waiting.shift()) {
      if (hasFailed || signal.aborted || !isOnline()) {
        return;
      }
      if (await cache.match(url)) {
        continue;
      }

      try {
        const response = await fetch(url);

        if (response.ok) {
          loaded++;
        }
      } catch {
        hasFailed = true;
      }
    }
  };

  await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, next));

  return loaded;
}
