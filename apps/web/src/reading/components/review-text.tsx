import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Review } from '../types';

export function ReviewText({ review }: { review: Review }) {
  const { t } = useTranslation();
  const [isShown, setIsShown] = useState(!review.hasSpoilers);

  if (!isShown) {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-muted text-sm">
        {t('reviews.spoilerHidden')}
        <button
          type="button"
          onClick={() => setIsShown(true)}
          className="min-h-11 text-accent underline underline-offset-4"
        >
          {t('reviews.show')}
        </button>
      </p>
    );
  }

  return (
    <p className="whitespace-pre-line break-words text-[15px] leading-relaxed">{review.text}</p>
  );
}
