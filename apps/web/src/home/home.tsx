import { useSearchParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { PageLayout } from '../books/components/page-layout';
import { SearchForm } from '../books/components/search-form';
import { SearchResults } from '../books/components/search-results';
import { parseSearch } from '../books/parse-search';
import { Welcome } from './welcome';

export function Home() {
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
      <SearchForm initialText={text} />
      {search.type === 'text' && (
        <div className="mt-8">
          <SearchResults text={search.text} />
        </div>
      )}
    </PageLayout>
  );
}
