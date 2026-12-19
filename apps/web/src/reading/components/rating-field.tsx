import { useTranslation } from 'react-i18next';

import { MAX_RATING } from '@owned/reading-domain';

import { Star } from '../../components/star';

const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1);
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five'] as const;

interface RatingFieldProps {
  rating?: number;
  isDisabled: boolean;
  onChange: (rating?: number) => void;
}

export function RatingField({ rating = 0, isDisabled, onChange }: RatingFieldProps) {
  const { t } = useTranslation();

  return (
    <fieldset
      className="flex min-w-0 flex-col gap-1 border-line border-t pt-3.5"
      disabled={isDisabled}
    >
      <legend className="sr-only">{t('reading.yourRating')}</legend>
      <div className="flex items-center justify-between gap-3">
        <span aria-hidden="true" className="font-semibold">
          {t('reading.yourRating')}
        </span>
        <span role="status" className="text-[13px] text-muted">
          {t(`reading.ratings.${WORDS[rating]}`)}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <div className="-ml-2 flex min-w-0">
          {STARS.map(value => (
            <button
              key={value}
              type="button"
              aria-label={t('reading.stars', { count: value })}
              aria-pressed={value === rating}
              className="flex h-12 w-[46px] min-w-0 cursor-pointer items-center justify-center disabled:cursor-default"
              onClick={() => onChange(value)}
            >
              <Star isOn={value <= rating} className="size-8" />
            </button>
          ))}
        </div>
        {rating > 0 && (
          <button
            type="button"
            aria-label={t('reading.removeRating')}
            className="h-11 cursor-pointer px-1 text-muted text-sm underline underline-offset-4 hover:text-ink"
            onClick={() => onChange()}
          >
            {t('reading.remove')}
          </button>
        )}
      </div>
    </fieldset>
  );
}
