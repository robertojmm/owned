import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';

interface ManualBookLinkProps {
  isbn?: string;
  title?: string;
}

export function manualBookPath({ isbn, title }: ManualBookLinkProps): string {
  const params = new URLSearchParams({ ...(isbn && { isbn }), ...(title && { title }) });

  return `/books/new?${params}`;
}

export function ManualBookCard({ isbn, title }: ManualBookLinkProps) {
  const { t } = useTranslation();

  return (
    <Link
      to={manualBookPath({ isbn, title })}
      className="flex items-center gap-3 rounded-2xl border border-line border-dashed px-4 py-3.5 hover:bg-ink/5"
    >
      <Icon name="pen" className="size-5 text-accent" />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="font-semibold text-[15px]">{t('manualBook.notListed')}</span>
        <span className="text-muted text-[13px]">{t('manualBook.addIt')}</span>
      </span>
      <Icon name="chevron" className="size-[18px] text-muted" />
    </Link>
  );
}
