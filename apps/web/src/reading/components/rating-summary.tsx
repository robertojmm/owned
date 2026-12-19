import { useTranslation } from 'react-i18next';

import { Bars } from '../../components/bars';

interface RatingSummaryProps {
  average: number;
  ratings: readonly number[];
}

export function RatingSummary({ average, ratings }: RatingSummaryProps) {
  const { t, i18n } = useTranslation();
  const count = ratings.reduce((total, votes) => total + votes, 0);

  return (
    <div className="flex items-center gap-5">
      <div className="flex w-[92px] shrink-0 flex-col gap-0.5">
        <span className="font-display font-semibold text-[46px] leading-none">
          {average.toLocaleString(i18n.resolvedLanguage, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })}
        </span>
        <span className="text-[13px] text-muted">{t('reading.ratingCount', { count })}</span>
      </div>
      <Bars
        bars={ratings
          .map((votes, index) => ({
            label: String(index + 1),
            name: t('reading.stars', { count: index + 1 }),
            count: votes,
          }))
          .reverse()}
      />
    </div>
  );
}
