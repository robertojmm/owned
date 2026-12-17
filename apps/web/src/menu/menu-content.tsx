import { useTranslation } from 'react-i18next';

import { useSession } from '../auth/auth-client';
import { LanguagePicker } from '../i18n/language-picker';
import { AccountMenu } from './account-menu';
import { MenuLink } from './menu-link';

const SECTIONS = [
  { to: '/', icon: 'search', label: 'menu.search' },
  { to: '/scan', icon: 'scan', label: 'menu.scan' },
  { to: '/owned', icon: 'owned', label: 'shelf.owned' },
  { to: '/wanted', icon: 'wanted', label: 'shelf.wanted' },
  { to: '/books/new', icon: 'add', label: 'manualBook.add' },
] as const;

export function MenuContent({ onSelect }: { onSelect?: () => void }) {
  const { t } = useTranslation();
  const { data: session } = useSession();

  return (
    <div className="flex flex-1 flex-col gap-6">
      {session && (
        <nav aria-label={t('menu.sections')} className="flex flex-col gap-1">
          {SECTIONS.map(({ to, icon, label }) => (
            <MenuLink key={to} to={to} icon={icon} onSelect={onSelect}>
              {t(label)}
            </MenuLink>
          ))}
        </nav>
      )}
      <div
        className={`flex flex-col gap-5 ${session ? 'mt-auto border-ink/15 border-t pt-5' : ''}`}
      >
        <AccountMenu onSelect={onSelect} />
        <div className="flex items-center justify-between px-4">
          <LanguagePicker className="-ml-2.5" />
          <span className="text-ink/50 text-sm tabular-nums">v{__APP_VERSION__}</span>
        </div>
      </div>
    </div>
  );
}
