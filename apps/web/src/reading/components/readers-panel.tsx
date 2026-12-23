import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Stars } from '../../components/stars';
import { Avatar } from '../../profile/components/avatar';
import { profilePath } from '../../profile/profile-path';
import { FollowReaderButton } from '../../social/components/follow-reader-button';
import { useBookReaders, useReadingStats } from '../api';
import type { BookReader } from '../types';
import { RatingSummary } from './rating-summary';

export function ReadersPanel({ userId, bookId }: { userId: string; bookId: string }) {
  const { t } = useTranslation();
  const { data } = useReadingStats(userId, bookId);
  const { data: named } = useBookReaders(userId, bookId);

  if (!data) {
    return null;
  }

  const { averageRating, ratings, readingCount, readCount } = data;
  const readers = [
    readCount > 0 && t('reading.readCount', { count: readCount }),
    readingCount > 0 && t('reading.readingCount', { count: readingCount }),
  ].filter(Boolean);

  return (
    <section
      aria-label={t('reading.readers')}
      className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <h2 className="font-display font-medium text-[22px]">{t('reading.readers')}</h2>
      {averageRating === undefined ? (
        <p className="text-muted text-sm">{t('reading.noRatings')}</p>
      ) : (
        <RatingSummary average={averageRating} ratings={ratings} />
      )}
      {readers.length > 0 && <p className="text-[13px] text-muted">{readers.join(' · ')}</p>}
      {named && named.read.length > 0 && (
        <Readers
          title={t('reading.namedRead')}
          readers={named.read}
          others={named.readCount - named.read.length}
        />
      )}
      {named && named.reading.length > 0 && (
        <Readers
          title={t('reading.namedReading')}
          readers={named.reading}
          others={named.readingCount - named.reading.length}
        />
      )}
    </section>
  );
}

function Readers({
  title,
  readers,
  others,
}: {
  title: string;
  readers: BookReader[];
  others: number;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-1 border-line border-t pt-3">
      <h3 className="font-semibold text-sm">{title}</h3>
      <ul className="flex flex-col">
        {readers.map(reader => (
          <li key={reader.username} className="flex min-h-11 items-center gap-3">
            <Link
              to={profilePath(reader.username)}
              className="flex min-w-0 flex-1 items-center gap-2.5 hover:text-accent"
            >
              <Avatar avatar={reader.avatar} name={reader.name} className="size-8 text-sm" />
              <span className="min-w-0 flex-1 truncate">{reader.name}</span>
              {reader.rating && <Stars rating={reader.rating} />}
            </Link>
            <FollowReaderButton username={reader.username} />
          </li>
        ))}
      </ul>
      {others > 0 && (
        <p className="text-[13px] text-muted">{t('reading.otherReaders', { count: others })}</p>
      )}
    </div>
  );
}
