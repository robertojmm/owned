import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { authClient, useSession } from '../auth/auth-client';
import { useNextPath, withNextPath } from '../auth/next-path';
import { MenuLink } from './menu-link';

const AUTH_PATHS = ['/sign-in', '/sign-up'];

export function AccountMenu({ onSelect }: { onSelect?: () => void }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const pendingPath = useNextPath();
  const { data: session, isPending } = useSession();

  if (isPending) {
    return null;
  }

  if (!session) {
    const nextPath = AUTH_PATHS.includes(pathname) ? pendingPath : pathname;

    return (
      <div className="flex flex-col gap-1">
        <MenuLink to={withNextPath('/sign-in', nextPath)} icon="account" onSelect={onSelect}>
          {t('auth.signIn')}
        </MenuLink>
        <MenuLink to={withNextPath('/sign-up', nextPath)} icon="add" onSelect={onSelect}>
          {t('auth.signUp')}
        </MenuLink>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 px-4">
      <span className="min-w-0 truncate font-semibold">
        {session.user.displayUsername ?? session.user.username ?? session.user.name}
      </span>
      <button
        type="button"
        className="shrink-0 cursor-pointer rounded-full border border-ink/40 px-3 py-1.5 text-sm hover:bg-ink/10"
        onClick={() => {
          onSelect?.();
          authClient.signOut();
        }}
      >
        {t('auth.signOut')}
      </button>
    </div>
  );
}
