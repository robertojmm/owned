import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { Icon, type IconName } from '../components/icon';
import { sectionOf, tabOf } from './sections';

const TABS = [
  { tab: 'home', to: '/', icon: 'home', label: 'menu.home' },
  { tab: 'owned', to: '/owned', icon: 'books', label: 'menu.owned' },
  { tab: 'wanted', to: '/wanted', icon: 'heart', label: 'menu.wanted' },
  { tab: 'more', to: '/more', icon: 'menu', label: 'menu.more' },
] as const satisfies readonly { tab: string; to: string; icon: IconName; label: string }[];

export function TabBar() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const current = tabOf(sectionOf(pathname, search));

  const tab = ({ tab, to, icon, label }: (typeof TABS)[number]) => (
    <Link
      key={tab}
      to={to}
      aria-current={current === tab ? 'page' : undefined}
      className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-1 text-[11px] ${
        current === tab ? 'font-semibold text-ink' : 'font-medium text-muted'
      }`}
    >
      <Icon name={icon} className="size-[22px]" />
      {t(label)}
    </Link>
  );

  return (
    <nav
      aria-label={t('menu.sections')}
      className="fixed inset-x-0 bottom-0 z-20 flex items-start border-line border-t bg-surface-deep/95 px-2 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur lg:hidden"
    >
      {TABS.slice(0, 2).map(tab)}
      <Link to="/scan" aria-label={t('menu.scan')} className="flex flex-1 justify-center">
        <span className="-mt-[26px] flex size-[58px] items-center justify-center rounded-[20px] bg-accent text-surface-deep shadow-[0_10px_24px_rgba(255,90,54,0.35)]">
          <Icon name="scan" className="size-[26px]" strokeWidth={2.2} />
        </span>
      </Link>
      {TABS.slice(2).map(tab)}
    </nav>
  );
}
