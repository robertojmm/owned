import { useTranslation } from 'react-i18next';

import { MAX_RATING } from '@owned/reading-domain';

import { Star } from './star';

export function Stars({ rating, className }: { rating: number; className?: string }) {
  const { t } = useTranslation();

  return (
    <span
      role="img"
      aria-label={t('readers.rating', { count: rating })}
      className="flex shrink-0 items-center gap-0.5"
    >
      {Array.from({ length: MAX_RATING }, (_, index) => (
        <Star key={index} isOn={index < rating} className={className} />
      ))}
    </span>
  );
}
