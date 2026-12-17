import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function BookNav() {
  const { t } = useTranslation();

  return (
    <nav className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link
        to="/scan"
        className="rounded-full border border-ink/40 px-6 py-3 font-semibold hover:bg-ink/10"
      >
        {t('scanner.scanAnother')}
      </Link>
      <Link to="/" className="text-accent underline underline-offset-4">
        {t('books.searchAnother')}
      </Link>
    </nav>
  );
}
