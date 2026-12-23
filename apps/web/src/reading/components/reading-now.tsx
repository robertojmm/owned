import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { BookCover } from '../../books/components/book-cover';
import { useKeptShelves } from '../../collection/api';
import { shelfPath } from '../../collection/shelf-path';
import type { ShelfBook } from '../../collection/types';
import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { useChangeReading, useReadings } from '../api';
import { finishOn, toDay } from '../days';
import { progressOf } from '../progress';
import type { BookReadings } from '../types';
import { ReadingProgress } from './reading-progress';

const SHOWN_BOOKS = 3;

export function ReadingNow({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { data: readings } = useReadings(userId);
  const owned = useKeptShelves(userId)?.owned;
  const books = (readings ?? [])
    .filter(({ status }) => status === 'reading')
    .flatMap(reading => {
      const book = owned?.find(({ bookId }) => bookId === reading.bookId);

      return book ? [{ book, reading }] : [];
    });

  if (books.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display font-medium text-[22px]">{t('reading.now')}</h2>
        {books.length > SHOWN_BOOKS && (
          <Link to="/owned?show=reading" className="text-accent text-sm">
            {t('home.seeAll')}
          </Link>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {books.slice(0, SHOWN_BOOKS).map(({ book, reading }) => (
          <Row key={reading.bookId} userId={userId} book={book} reading={reading} />
        ))}
      </ul>
    </section>
  );
}

function Row({
  userId,
  book,
  reading,
}: {
  userId: string;
  book: ShelfBook;
  reading: BookReadings;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const change = useChangeReading(userId);
  const title = book.title ?? t('books.book');
  const path = shelfPath(book);
  const state = { edition: { title, coverUrl: book.coverUrl } };

  const current = reading.readings.find(({ isFinished }) => !isFinished);
  const isbn = book.entries.find(entry => entry.isbn)?.isbn;

  const finish = () => {
    if (current) {
      change.mutate(
        {
          type: 'save-reading',
          bookId: reading.bookId,
          reading: finishOn(current, toDay(new Date())),
        },
        { onSuccess: () => navigate(path, { state }) },
      );
    }
  };

  return (
    <li className="flex items-center gap-3.5 rounded-[20px] border border-line bg-surface p-4">
      <Link to={path} state={state} aria-label={title} className="shrink-0">
        <BookCover
          url={book.coverUrl}
          title={title}
          author={book.authors[0]}
          isSmall
          className="w-16"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link to={path} state={state} className="font-semibold text-[17px] leading-tight">
          {title}
        </Link>
        {book.authors.length > 0 && (
          <span className="truncate text-[13px] text-muted">{book.authors.join(', ')}</span>
        )}
        {current && (
          <div className="mt-1.5">
            <ReadingProgress
              userId={userId}
              bookId={reading.bookId}
              reading={current}
              isbn={isbn}
              onFinish={finish}
            />
          </div>
        )}
        {!(current && progressOf(current)?.isAtTheEnd) && (
          <button
            type="button"
            disabled={change.isPending}
            className={`mt-1 self-start ${SMALL_OTHER_BUTTON}`}
            onClick={finish}
          >
            {t('reading.finish')}
          </button>
        )}
        {change.isError && (
          <span role="alert" className="text-accent text-[13px]">
            {t('collection.changeFailed')}
          </span>
        )}
      </div>
    </li>
  );
}
