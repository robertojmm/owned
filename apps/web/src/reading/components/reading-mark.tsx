import { useTranslation } from 'react-i18next';

import { Star } from '../../components/star';
import type { BookReadings } from '../types';

export function ReadingMark({ status, rating }: BookReadings) {
  const { t } = useTranslation();

  if (status !== 'read' || !rating) {
    return <span className="text-muted text-xs">{t(`reading.status.${status}`)}</span>;
  }

  return (
    <span
      role="img"
      aria-label={t('reading.yourRatingIs', { rating })}
      className="inline-flex items-center gap-1 text-xs tabular-nums"
    >
      <Star />
      {rating}
    </span>
  );
}
