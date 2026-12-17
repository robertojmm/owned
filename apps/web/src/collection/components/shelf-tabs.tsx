import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

export function ShelfTabs() {
  const { t } = useTranslation();

  return (
    <nav className="mb-8 flex gap-3">
      {(['owned', 'wanted'] as const).map(list => (
        <NavLink
          key={list}
          to={`/${list}`}
          className="flex-1 rounded-full border border-ink/40 px-4 py-2.5 text-center font-semibold hover:bg-ink/10 aria-[current=page]:border-accent aria-[current=page]:bg-accent/15"
        >
          {t(`shelf.${list}`)}
        </NavLink>
      ))}
    </nav>
  );
}
