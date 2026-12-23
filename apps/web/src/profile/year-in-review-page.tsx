import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useParams } from 'react-router';

import { ApiError } from '../api/client';
import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BookCover } from '../books/components/book-cover';
import { BackButton } from '../components/back-button';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { Stars } from '../components/stars';
import { GoalBar } from '../reading/components/goal-card';
import { useYearInReview } from './api';
import { Avatar } from './components/avatar';
import { drawYearCard } from './draw-year-card';
import { profilePath } from './profile-path';
import { shareImage } from './share-image';
import type { YearBook, YearInReview } from './types';
import { yearPath } from './year-path';

const PANEL = 'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4';
const TITLE = 'font-display font-medium text-[22px]';

export default function YearInReviewPage() {
  const session = useSession();
  const { pathname } = useLocation();
  const { username = '', year = '' } = useParams();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', pathname)} replace />;
  }
  if (!/^(19|20)\d{2}$/.test(year)) {
    return <Navigate to={profilePath(username)} replace />;
  }

  return (
    <PageLayout>
      <meta name="robots" content="noindex, nofollow" />
      <header className="flex h-11 items-center">
        <BackButton fallback={profilePath(username)} />
      </header>
      {session.data && <Review username={username} year={Number(year)} />}
    </PageLayout>
  );
}

function Review({ username, year }: { username: string; year: number }) {
  const { t } = useTranslation();
  const review = useYearInReview(username, year);
  const status = review.error instanceof ApiError ? review.error.status : undefined;
  const problem = status === 404 || status === 400 ? 'gone' : status === 429 ? 'busy' : 'failed';

  return (
    <div className="mt-3 flex flex-col gap-[18px]">
      <title>{`${t('year.page', { year })} · Owned?`}</title>
      {review.isPending && (
        <p role="status" className="text-muted">
          {t('year.loading')}
        </p>
      )}
      {review.isError && (
        <Notice
          title={t(`readers.problems.${problem}.title`)}
          hint={t(`readers.problems.${problem}.hint`)}
          onRetry={problem === 'gone' ? undefined : () => review.refetch()}
        />
      )}
      {review.data && <Details review={review.data} />}
    </div>
  );
}

function Details({ review }: { review: YearInReview }) {
  const { t, i18n } = useTranslation();
  const { username, name, avatar, isOwn, year, readCount, books } = review;
  const hiddenCount = Math.max(0, readCount - new Set(books.map(({ bookId }) => bookId)).size);

  return (
    <>
      <div className="flex items-center gap-4">
        <Link to={profilePath(username)} aria-label={name} className="shrink-0">
          <Avatar avatar={avatar} name={name} className="size-14 text-2xl" />
        </Link>
        <h1 className="min-w-0 break-words font-display font-semibold text-[30px] leading-[1.05] lg:text-[38px]">
          {isOwn ? t('year.own', { year }) : t('year.theirs', { year, name })}
        </h1>
      </div>
      <Years review={review} />
      {review.goal && (
        <section aria-label={t('goal.title', { year })} className={PANEL}>
          <h2 className={TITLE}>{t('goal.title', { year })}</h2>
          <GoalBar year={year} goal={review.goal} />
          {review.goal.finishedCount > readCount && (
            <p className="text-[13px] text-muted leading-relaxed">{t('goal.undated')}</p>
          )}
        </section>
      )}
      {readCount === 0 ? (
        <p className={`${PANEL} text-muted`}>{t('year.none', { year })}</p>
      ) : (
        <>
          <Headline review={review} />
          <Figures review={review} />
          <Months months={review.months} year={year} />
          <Highlights review={review} />
          <section className="flex flex-col gap-3">
            <h2 className={TITLE}>{t('year.books')}</h2>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {books.map(book => (
                <li key={`${book.bookId}-${book.finishedOn ?? ''}`}>
                  <Link
                    to={`/books/by-id/${book.bookId}`}
                    className="flex flex-col gap-1.5 hover:text-accent"
                  >
                    <BookCover
                      url={book.coverUrl}
                      title={book.title}
                      author={book.authors[0]}
                      className="w-full"
                    />
                    {book.rating && <Stars rating={book.rating} className="size-3" />}
                    {book.finishedOn && (
                      <span className="text-[12px] text-muted">
                        {new Date(`${book.finishedOn}T12:00:00`).toLocaleDateString(
                          i18n.resolvedLanguage,
                          { day: 'numeric', month: 'short' },
                        )}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            {hiddenCount > 0 && (
              <p className="text-[13px] text-muted">{t('year.hidden', { count: hiddenCount })}</p>
            )}
          </section>
        </>
      )}
      <Notes review={review} />
    </>
  );
}

function Years({ review }: { review: YearInReview }) {
  const { t } = useTranslation();
  const years = [...new Set([review.year, ...review.years])].sort((a, b) => b - a);

  if (years.length < 2) {
    return null;
  }

  return (
    <nav aria-label={t('year.years')}>
      <ul className="flex flex-wrap gap-2">
        {years.map(year => (
          <li key={year}>
            <Link
              to={yearPath(review.username, year)}
              replace
              aria-current={year === review.year ? 'page' : undefined}
              className="flex min-h-9 items-center rounded-full border border-line px-3.5 text-sm tabular-nums hover:bg-raised aria-[current=page]:border-accent aria-[current=page]:text-accent"
            >
              {year}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Headline({ review }: { review: YearInReview }) {
  const { t, i18n } = useTranslation();
  const { readCount, previousYearCount, year, isOwn } = review;
  const change = readCount - (previousYearCount ?? 0);
  const comparison =
    previousYearCount === undefined
      ? undefined
      : change === 0
        ? t('year.same', { year: year - 1 })
        : t(change > 0 ? 'year.more' : 'year.fewer', { count: Math.abs(change), year: year - 1 });

  return (
    <section className={`${PANEL} gap-1`}>
      <span className="font-display font-semibold text-[72px] text-accent leading-none tabular-nums">
        {readCount.toLocaleString(i18n.resolvedLanguage)}
      </span>
      <span className="text-[17px]">
        {t(isOwn ? 'year.readOwn' : 'year.readTheirs', { count: readCount, year })}
      </span>
      {comparison && <span className="text-[13px] text-muted">{comparison}</span>}
      {isOwn && <ShareButton review={review} />}
    </section>
  );
}

function Figures({ review }: { review: YearInReview }) {
  const { t, i18n } = useTranslation();
  const { pages, months, averageRating, rereadCount, addedCount, isOwn } = review;
  const readingCount = months.reduce((total, count) => total + count, 0);
  const format = (value: number, digits = 0) =>
    value.toLocaleString(i18n.resolvedLanguage, { maximumFractionDigits: digits });

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {pages && (
        <Figure
          value={format(pages.total)}
          label={t('year.pages')}
          hint={
            pages.bookCount < readingCount
              ? t('year.pagesOf', { known: pages.bookCount, count: readingCount })
              : undefined
          }
        />
      )}
      {averageRating !== undefined && (
        <Figure value={format(averageRating, 1)} label={t('year.average')} />
      )}
      <Figure value={format(rereadCount)} label={t('year.rereads')} />
      <Figure value={format(addedCount)} label={t(isOwn ? 'year.addedOwn' : 'year.addedTheirs')} />
    </ul>
  );
}

function Figure({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <li className="flex flex-col gap-1 rounded-[20px] border border-line bg-surface p-4">
      <span className="font-display font-semibold text-[30px] leading-none tabular-nums">
        {value}
      </span>
      <span className="text-[13px] text-muted">{label}</span>
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </li>
  );
}

function Months({ months, year }: { months: number[]; year: number }) {
  const { t, i18n } = useTranslation();
  const highest = Math.max(1, ...months);
  const nameOf = (month: number, style: 'narrow' | 'long') =>
    new Date(year, month, 1).toLocaleDateString(i18n.resolvedLanguage, { month: style });

  return (
    <section className={PANEL}>
      <h2 className={TITLE}>{t('year.months')}</h2>
      <ol className="grid h-40 grid-cols-12 items-end gap-1.5">
        {months.map((count, month) => (
          <li
            key={nameOf(month, 'long')}
            className="flex h-full flex-col items-center justify-end gap-1.5"
          >
            <span className="sr-only">{`${nameOf(month, 'long')}: ${count}`}</span>
            <span aria-hidden="true" className="text-[11px] text-ink tabular-nums">
              {count > 0 ? count : ''}
            </span>
            <span
              aria-hidden="true"
              className={`w-full max-w-7 rounded-t-[6px] ${count > 0 ? 'bg-other' : 'bg-raised'}`}
              style={{ height: count > 0 ? `${(count / highest) * 100}%` : '3px' }}
            />
            <span aria-hidden="true" className="text-[11px] text-muted uppercase">
              {nameOf(month, 'narrow')}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Highlights({ review }: { review: YearInReview }) {
  const { t } = useTranslation();
  const { favorites, topAuthor, fastest, longest, isOwn } = review;

  if (!favorites.length && !topAuthor && !fastest) {
    return null;
  }

  return (
    <section className={PANEL}>
      <h2 className={TITLE}>{t('year.highlights')}</h2>
      {favorites.length > 0 && (
        <Highlight title={t(isOwn ? 'year.favoritesOwn' : 'year.favoritesTheirs')}>
          <ul className="flex gap-3">
            {favorites.map(book => (
              <li key={book.bookId} className="w-[88px]">
                <BookLink book={book} />
              </li>
            ))}
          </ul>
        </Highlight>
      )}
      {topAuthor && (
        <Highlight title={t('year.topAuthor')}>
          <p>
            <span className="font-display font-semibold text-[20px]">{topAuthor.name}</span>{' '}
            <span className="text-muted text-sm">
              {t('shelf.count', { count: topAuthor.count })}
            </span>
          </p>
        </Highlight>
      )}
      {fastest && longest && (
        <div className="grid grid-cols-2 gap-3 border-line border-t pt-3">
          <Timed title={t('year.fastest')} book={fastest} />
          <Timed title={t('year.longest')} book={longest} />
        </div>
      )}
    </section>
  );
}

function Highlight({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-line border-t pt-3 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="font-semibold text-sm">{title}</h3>
      {children}
    </div>
  );
}

function Timed({ title, book }: { title: string; book: YearBook & { days: number } }) {
  const { t } = useTranslation();

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className="font-semibold text-sm">{title}</h3>
      <Link to={`/books/by-id/${book.bookId}`} className="truncate hover:text-accent">
        {book.title}
      </Link>
      <span className="text-[13px] text-muted">{t('year.days', { count: book.days })}</span>
    </div>
  );
}

function BookLink({ book }: { book: YearBook }) {
  return (
    <Link to={`/books/by-id/${book.bookId}`} aria-label={book.title} className="block">
      <BookCover
        url={book.coverUrl}
        title={book.title}
        author={book.authors[0]}
        className="w-full"
      />
    </Link>
  );
}

function Notes({ review }: { review: YearInReview }) {
  const { t } = useTranslation();
  const notes = [
    review.isOwn &&
      review.pendingPageCount > 0 &&
      t('year.pending', { count: review.pendingPageCount }),
    review.undatedCount && t('year.undated', { count: review.undatedCount }),
    !review.isOwn && t('year.privacy'),
  ].filter(Boolean);

  return notes.length > 0 ? (
    <div className="flex flex-col gap-1 text-[13px] text-muted">
      {notes.map(note => (
        <p key={String(note)}>{note}</p>
      ))}
    </div>
  ) : null;
}

function ShareButton({ review }: { review: YearInReview }) {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<'idle' | 'drawing' | 'failed'>('idle');
  const { year, readCount, pages, favorites, topAuthor } = review;
  const format = (value: number) => value.toLocaleString(i18n.resolvedLanguage);

  async function share() {
    setState('drawing');

    try {
      const image = await drawYearCard(review, {
        heading: t('year.card.heading', { year }),
        readLabel: t('year.card.read', { count: readCount }),
        details: [
          pages && t('year.card.pages', { count: pages.total, pages: format(pages.total) }),
          topAuthor && t('year.card.author', { name: topAuthor.name }),
        ].filter((detail): detail is string => Boolean(detail)),
        favorite: favorites[0] && t('year.card.favorite', { title: favorites[0].title }),
        footer: t('year.card.footer'),
      });
      await shareImage(image, `owned-${review.username}-${year}.png`, t('year.page', { year }));
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      <button
        type="button"
        onClick={share}
        disabled={state === 'drawing'}
        className="flex h-12 items-center justify-center gap-2.5 self-start rounded-[14px] bg-accent px-5 font-semibold text-[15px] text-surface-deep hover:brightness-110 disabled:opacity-60"
      >
        {state === 'drawing' ? t('year.drawing') : t('year.share')}
      </button>
      {state === 'failed' && (
        <p role="alert" className="text-[13px] text-wanted">
          {t('year.shareFailed')}
        </p>
      )}
    </div>
  );
}
