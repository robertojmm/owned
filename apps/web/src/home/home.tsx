import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { SearchForm } from '../books/components/search-form';
import { SearchResults } from '../books/components/search-results';
import { parseSearch } from '../books/parse-search';
import { PendingBooks } from '../collection/components/pending-books';
import { ShelfTabs } from '../collection/components/shelf-tabs';
import { PageLayout } from '../components/page-layout';
import { Welcome } from './welcome';

export function Home() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const [searchParams] = useSearchParams();
  const text = searchParams.get('q') ?? '';

  if (!session) {
    return <Welcome />;
  }

  const search = parseSearch(text);

  return (
    <PageLayout>
      <title>{text ? `${text} · Owned?` : 'Owned?'}</title>
      <Link
        to="/scan"
        className="mb-4 block rounded-3xl bg-accent px-6 py-5 text-center font-semibold text-surface-deep text-xl shadow-lg hover:brightness-110"
      >
        {t('scanner.scan')}
      </Link>
      <ShelfTabs />
      <SearchForm initialText={text} />
      {search.type === 'text' && (
        <div className="mt-8">
          <SearchResults text={search.text} />
        </div>
      )}
      {!text && <PendingBooks userId={session.user.id} />}
    </PageLayout>
  );
}
