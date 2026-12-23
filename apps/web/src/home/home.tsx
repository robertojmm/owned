import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import type { BookPageState } from '../books/book-page';
import { BookCover } from '../books/components/book-cover';
import { SearchForm } from '../books/components/search-form';
import { SearchResults } from '../books/components/search-results';
import { parseSearch } from '../books/parse-search';
import { useShelf } from '../collection/api';
import { shelfPath } from '../collection/shelf-path';
import { Icon } from '../components/icon';
import { Logo } from '../components/logo';
import { PageLayout } from '../components/page-layout';
import { DemoSourceCard } from '../demo/components/demo-source-card';
import { useCounts } from '../navigation/use-counts';
import { NotificationBell } from '../notifications/components/notification-bell';
import { useInstall } from '../pwa/install';
import { GoalCard } from '../reading/components/goal-card';
import { ReadingNow } from '../reading/components/reading-now';
import { HomeActivity } from '../social/components/home-activity';
import { Landing } from './landing';
import { Welcome } from './welcome';

const RECENT_BOOKS = 3;

export function Home() {
  const { data: session, isPending } = useSession();
  const [searchParams] = useSearchParams();
  const text = searchParams.get('q') ?? '';
  const { isInstalled } = useInstall();

  if (!session) {
    return isPending ? null : isInstalled ? <Welcome /> : <Landing />;
  }

  const search = parseSearch(text);

  return (
    <PageLayout>
      <title>{text ? `${text} · Owned?` : 'Owned?'}</title>
      {search.type === 'text' ? (
        <>
          <SearchForm key={text} initialText={text} />
          <SearchResults userId={session.user.id} text={search.text} />
        </>
      ) : (
        <Dashboard userId={session.user.id} />
      )}
    </PageLayout>
  );
}

function Dashboard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const counts = useCounts();

  return (
    <div className="flex flex-col gap-[22px]">
      <header className="flex h-11 items-center justify-between lg:hidden">
        <Logo className="text-[22px]" />
        <div className="flex items-center gap-2">
          {counts.owned !== undefined && (
            <span className="text-[13px] text-muted">
              {t('home.count', { count: counts.owned })}
            </span>
          )}
          <NotificationBell />
        </div>
      </header>
      <h1 className="mt-2 font-display font-medium text-[36px] leading-[1.08] tracking-[-0.02em] lg:mt-0 lg:text-[44px]">
        {t('home.question')}
      </h1>
      <SearchForm initialText="" />
      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/scan"
          className="flex h-32 flex-col justify-between rounded-[22px] bg-accent p-4 text-surface-deep hover:brightness-110"
        >
          <Icon name="scan" className="size-[30px]" strokeWidth={2.2} />
          <span className="whitespace-pre-line font-semibold text-[17px] leading-tight">
            {t('home.scan')}
          </span>
        </Link>
        <Link
          to="/scan?mode=many"
          className="flex h-32 flex-col justify-between rounded-[22px] border border-line bg-surface p-4 hover:bg-raised"
        >
          <Icon name="stack" className="size-[30px]" />
          <span className="whitespace-pre-line font-semibold text-[17px] leading-tight">
            {t('home.addMany')}
          </span>
        </Link>
      </div>
      {counts.pending ? (
        <Link
          to="/pending"
          className="flex items-center gap-3 rounded-2xl border border-line border-dashed bg-surface px-4 py-3.5 hover:bg-raised"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-raised text-other">
            <Icon name="clock" />
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-semibold text-[15px]">
              {t('home.completing', { count: counts.pending })}
            </span>
            <span className="text-[13px] text-muted">{t('home.completingHint')}</span>
          </span>
        </Link>
      ) : null}
      <ReadingNow userId={userId} />
      <GoalCard userId={userId} />
      <RecentBooks userId={userId} />
      <HomeActivity />
      <DemoSourceCard />
    </div>
  );
}

function RecentBooks({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const shelf = useShelf(userId, 'owned');
  const books = (shelf.data ?? []).filter(book => book.title).slice(0, RECENT_BOOKS);

  if (books.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display font-medium text-[22px]">{t('home.recent')}</h2>
        <Link to="/owned" className="text-accent text-sm">
          {t('home.seeAll')}
        </Link>
      </div>
      <ul className="flex gap-3.5">
        {books.map(book => (
          <li key={book.bookId ?? book.entries[0].id} className="w-24">
            <Link
              to={shelfPath(book)}
              state={
                {
                  edition: { title: book.title ?? '', coverUrl: book.coverUrl },
                } satisfies BookPageState
              }
              aria-label={book.title}
            >
              <BookCover
                url={book.coverUrl}
                title={book.title ?? ''}
                author={book.authors[0]}
                className="w-24"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
