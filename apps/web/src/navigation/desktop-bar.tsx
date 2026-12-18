import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SearchForm } from '../books/components/search-form';
import { Icon } from '../components/icon';

export function DesktopBar() {
  const { t } = useTranslation();

  return (
    <div className="mb-8 hidden items-center gap-4 lg:flex">
      <div className="flex-1">
        <SearchForm initialText="" placeholder={t('books.searchAnywhere')} />
      </div>
      <Link
        to="/scan?mode=many"
        className="flex h-[52px] items-center gap-2.5 rounded-2xl border border-line px-5 font-semibold text-sm hover:bg-ink/5"
      >
        <Icon name="stack" className="size-[18px]" />
        {t('menu.addMany')}
      </Link>
    </div>
  );
}
