import { useTranslation } from 'react-i18next';

import { useReadingStats } from '../api';
import { RatingSummary } from './rating-summary';

export function ReadersPanel({ userId, bookId }: { userId: string; bookId: string }) {
  const { t } = useTranslation();
  const { data } = useReadingStats(userId, bookId);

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
    </section>
  );
}
