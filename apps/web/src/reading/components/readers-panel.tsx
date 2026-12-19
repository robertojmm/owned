import { useTranslation } from 'react-i18next';

import { useReadingStats } from '../api';

export function ReadersPanel({ userId, bookId }: { userId: string; bookId: string }) {
  const { t, i18n } = useTranslation();
  const { data } = useReadingStats(userId, bookId);

  if (!data) {
    return null;
  }

  const { averageRating, ratingCount, ratings, readingCount, readCount } = data;
  const highest = Math.max(...ratings);
  const average = averageRating?.toLocaleString(i18n.resolvedLanguage, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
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
      {average ? (
        <div className="flex items-center gap-5">
          <div className="flex w-[92px] shrink-0 flex-col gap-0.5">
            <span className="font-display font-semibold text-[46px] leading-none">{average}</span>
            <span className="text-[13px] text-muted">
              {t('reading.ratingCount', { count: ratingCount })}
            </span>
          </div>
          <ul className="flex flex-1 flex-col gap-[5px]">
            {ratings
              .map((count, index) => ({ count, stars: index + 1 }))
              .reverse()
              .map(({ count, stars }) => (
                <li key={stars} className="flex items-center gap-2 text-muted text-xs tabular-nums">
                  <span className="sr-only">
                    {`${t('reading.stars', { count: stars })}: ${count}`}
                  </span>
                  <span aria-hidden="true" className="w-2">
                    {stars}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-[7px] flex-1 overflow-hidden rounded-full bg-raised"
                  >
                    <span
                      className="block h-full rounded-full bg-other"
                      style={{ width: `${(count / highest) * 100}%` }}
                    />
                  </span>
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted text-sm">{t('reading.noRatings')}</p>
      )}
      {readers.length > 0 && <p className="text-[13px] text-muted">{readers.join(' · ')}</p>}
    </section>
  );
}
