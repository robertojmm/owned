import { useSearchParams } from 'react-router';

const PARAM = 'next';

/** Links to the sign-in or sign-up page, so that the user comes back to where they were. */
export function withNextPath(path: string, nextPath: string): string {
  return nextPath === '/' ? path : `${path}?${new URLSearchParams({ [PARAM]: nextPath })}`;
}

/** Where to go after signing in or up. Only paths of this site: never another one. */
export function useNextPath(): string {
  const [searchParams] = useSearchParams();
  const next = searchParams.get(PARAM);

  return next?.startsWith('/') && !next.startsWith('//') ? next : '/';
}
