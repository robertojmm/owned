import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useParams } from 'react-router';

import { MAX_RATING } from '@owned/reading-domain';

import { ApiError } from '../api/client';
import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BookCover } from '../books/components/book-cover';
import { BackButton } from '../components/back-button';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { Star } from '../components/star';
import { usePublicProfile } from './api';
import { Avatar } from './components/avatar';
import type { ProfileBook, PublicProfile } from './types';

export default function PublicProfilePage() {
  const session = useSession();
  const { pathname } = useLocation();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', pathname)} replace />;
  }

  return (
    <PageLayout>
      <meta name="robots" content="noindex, nofollow" />
      <header className="flex h-11 items-center">
        <BackButton fallback="/" />
      </header>
      {session.data && <Profile />}
    </PageLayout>
  );
}

function Profile() {
  const { t } = useTranslation();
  const { username = '' } = useParams();
  const profile = usePublicProfile(username);
  const status = profile.error instanceof ApiError ? profile.error.status : undefined;
  const problem = status === 404 || status === 400 ? 'gone' : status === 429 ? 'busy' : 'failed';

  return (
    <div className="mt-3 flex flex-col gap-[18px]">
      <title>{`${profile.data?.name ?? t('readers.page')} · Owned?`}</title>
      {profile.isPending && (
        <p role="status" className="text-muted">
          {t('readers.loading')}
        </p>
      )}
      {profile.isError && (
        <Notice
          title={t(`readers.problems.${problem}.title`)}
          hint={t(`readers.problems.${problem}.hint`)}
          onRetry={problem === 'gone' ? undefined : () => profile.refetch()}
        />
      )}
      {profile.data && <Details profile={profile.data} />}
    </div>
  );
}

function Details({ profile }: { profile: PublicProfile }) {
  const { t, i18n } = useTranslation();
  const { name, avatar, memberSince, isOwn, isPublic, ownedCount, readCount, reading, read } =
    profile;

  return (
    <>
      {isOwn && (
        <p className="rounded-[20px] border border-line bg-surface p-4 text-sm leading-relaxed">
          {t(isPublic ? 'readers.ownPublic' : 'readers.ownPrivate')}{' '}
          <Link to="/profile" className="text-accent underline underline-offset-4">
            {t('readers.change')}
          </Link>
        </p>
      )}
      <div className="flex items-center gap-4">
        <Avatar avatar={avatar} name={name} className="size-[72px] text-3xl" />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="break-words font-display font-semibold text-[32px] leading-[1.05] lg:text-[40px]">
            {name}
          </h1>
          <p className="text-[15px] text-muted">
            {t('profile.memberSince', {
              date: new Date(memberSince).toLocaleDateString(i18n.resolvedLanguage, {
                month: 'long',
                year: 'numeric',
              }),
            })}
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3">
        <Figure count={ownedCount} label={t('readers.owned')} />
        <Figure count={readCount} label={t('readers.read')} />
      </ul>
      {reading.length > 0 && (
        <Shelf title={t('readers.readingNow')}>
          {reading.map(book => (
            <BookRow key={book.bookId} book={book} />
          ))}
        </Shelf>
      )}
      <Shelf title={t('readers.readBooks')}>
        {read.length > 0 ? (
          read.map(book => <BookRow key={book.bookId} book={book} hasRating />)
        ) : (
          <li className="text-muted">{t('readers.noneRead')}</li>
        )}
      </Shelf>
    </>
  );
}

function Figure({ count, label }: { count: number; label: string }) {
  const { i18n } = useTranslation();

  return (
    <li className="flex flex-col gap-1 rounded-[20px] border border-line bg-surface p-4">
      <span className="font-display font-semibold text-[34px] leading-none tabular-nums">
        {count.toLocaleString(i18n.resolvedLanguage)}
      </span>
      <span className="text-[13px] text-muted">{label}</span>
    </li>
  );
}

function Shelf({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="font-display font-medium text-[22px]">{title}</h2>
      <ul>{children}</ul>
    </section>
  );
}

function BookRow({ book, hasRating = false }: { book: ProfileBook; hasRating?: boolean }) {
  const { t } = useTranslation();
  const { bookId, title, authors, coverUrl, rating } = book;
  const path = `/books/by-id/${bookId}`;

  return (
    <li className="flex items-center gap-3.5 border-line border-t py-3.5 first:border-t-0">
      <Link to={path} aria-label={title} className="shrink-0">
        <BookCover url={coverUrl} title={title} author={authors[0]} isSmall className="w-[52px]" />
      </Link>
      <span className="flex min-w-0 flex-col gap-1">
        <Link
          to={path}
          className="font-display font-semibold text-[18px] leading-tight hover:text-accent"
        >
          {title}
        </Link>
        {authors.length > 0 && <span className="text-muted text-sm">{authors.join(', ')}</span>}
        {hasRating && rating && (
          <span
            role="img"
            aria-label={t('readers.rating', { count: rating })}
            className="flex items-center gap-0.5"
          >
            {Array.from({ length: MAX_RATING }, (_, index) => (
              <Star key={index} isOn={index < rating} />
            ))}
          </span>
        )}
      </span>
    </li>
  );
}
