import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { ApiError } from '../api/client';
import { useSession } from '../auth/auth-client';
import { BookCover } from '../books/components/book-cover';
import { describeWish } from '../collection/describe-wish';
import { Logo } from '../components/logo';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { useSharedWishList } from './api';
import type { SharedWish } from './types';

export default function SharedWishListPage() {
  const { t } = useTranslation();
  const { token = '' } = useParams();
  const { data: session } = useSession();
  const list = useSharedWishList(token);
  const status = list.error instanceof ApiError ? list.error.status : undefined;
  const problem = status === 404 || status === 400 ? 'gone' : status === 429 ? 'busy' : 'failed';

  return (
    <PageLayout hasNavigation={Boolean(session)}>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="referrer" content="no-referrer" />
      <title>
        {`${list.data ? t('sharing.title', { name: list.data.ownerName }) : t('sharing.page')} · Owned?`}
      </title>
      <header className="flex h-11 items-center">
        <Link to={session ? '/' : '/about'} aria-label="Owned?" className="text-[22px]">
          <Logo />
        </Link>
      </header>

      <div className="mt-4 flex flex-col gap-4">
        {list.isPending && (
          <p role="status" className="text-muted">
            {t('sharing.loading')}
          </p>
        )}

        {list.isError && (
          <Notice
            title={t(`sharing.problems.${problem}.title`)}
            hint={t(`sharing.problems.${problem}.hint`)}
            onRetry={problem === 'gone' ? undefined : () => list.refetch()}
          />
        )}

        {list.data && (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-display font-semibold text-[34px] leading-[1.05] lg:text-[40px]">
                {t('sharing.title', { name: list.data.ownerName })}
              </h1>
              <p role="status" className="text-[15px] text-muted">
                {list.data.wishes.length > 0
                  ? t('sharing.count', { count: list.data.wishes.length })
                  : t('sharing.empty')}
              </p>
            </div>
            <ul>
              {list.data.wishes.map((wish, index) => (
                <SharedWishRow key={`${index}-${wish.title}`} wish={wish} />
              ))}
            </ul>
          </>
        )}

        {!session && (
          <p className="border-line border-t pt-4 text-muted text-sm">
            {t('sharing.madeWith')}{' '}
            <Link to="/about" className="text-accent underline underline-offset-4">
              {t('sharing.whatIsOwned')}
            </Link>
          </p>
        )}
      </div>
    </PageLayout>
  );
}

function SharedWishRow({ wish }: { wish: SharedWish }) {
  const { t } = useTranslation();
  const { title, originalTitle, authors, coverUrl, editions } = wish;
  const name = title ?? `ISBN ${editions[0]?.isbn ?? ''}`;

  return (
    <li className="flex items-center gap-3.5 border-line border-t py-3.5">
      <BookCover
        url={coverUrl}
        title={name}
        author={authors[0]}
        isSmall
        className="w-[52px] shrink-0"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-display font-semibold text-[18px] leading-tight">{name}</span>
        {originalTitle && <span className="text-muted text-[13px] italic">{originalTitle}</span>}
        {authors.length > 0 && <span className="text-muted text-sm">{authors.join(', ')}</span>}
        {title &&
          editions.map(edition => (
            <span key={edition.isbn ?? 'any'} className="text-[13px]">
              {describeWish(edition, t)}
            </span>
          ))}
      </span>
    </li>
  );
}
