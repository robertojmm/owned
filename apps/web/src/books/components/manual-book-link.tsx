import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

interface ManualBookLinkProps {
  isbn?: string;
  title?: string;
}

export function ManualBookLink({ isbn, title }: ManualBookLinkProps) {
  const { t } = useTranslation();
  const params = new URLSearchParams({ ...(isbn && { isbn }), ...(title && { title }) });

  return (
    <Link
      to={`/books/new?${params}`}
      className="inline-block rounded-full border border-ink/40 px-5 py-2.5 font-semibold hover:bg-ink/10"
    >
      {t('manualBook.add')}
    </Link>
  );
}
