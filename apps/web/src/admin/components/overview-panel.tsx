import { useTranslation } from 'react-i18next';

import { type AdminAction, useOverview } from '../api';
import { timeAgo } from '../time-ago';
import { CARD, SECTION_TITLE } from './admin-styles';

export function OverviewPanel() {
  const { t, i18n } = useTranslation();
  const overview = useOverview();

  if (overview.isError) {
    return <p className="text-muted">{t('admin.loadFailed')}</p>;
  }
  if (!overview.data) {
    return <p className="text-muted">{t('admin.loading')}</p>;
  }

  const figures = overview.data;
  const tiles = [
    {
      label: t('admin.figures.reports'),
      value: figures.pendingReportCount,
      isAlert: figures.pendingReportCount > 0,
      isWide: true,
    },
    { label: t('admin.figures.readers'), value: figures.readerCount },
    { label: t('admin.figures.activeWeek'), value: figures.activeLastWeek },
    { label: t('admin.figures.activeMonth'), value: figures.activeLastMonth },
    { label: t('admin.figures.demos'), value: figures.demoCount },
    { label: t('admin.figures.catalog'), value: figures.catalogBookCount },
    { label: t('admin.figures.pending'), value: figures.pendingBookCount },
    { label: t('admin.figures.publicProfiles'), value: figures.publicProfileCount },
    { label: t('admin.figures.reviews'), value: figures.reviewCount },
  ];
  const highest = Math.max(1, ...figures.signUps.map(({ count }) => count));
  const signUpTotal = figures.signUps.reduce((sum, { count }) => sum + count, 0);

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(({ label, value, isAlert = false, isWide = false }) => (
          <li
            key={label}
            className={`flex flex-col gap-1 rounded-[18px] border bg-surface p-4 ${
              isAlert ? 'border-wanted/50 text-wanted' : 'border-line'
            } ${isWide ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <span className="font-display font-semibold text-[28px] tabular-nums leading-none">
              {value.toLocaleString(i18n.resolvedLanguage)}
            </span>
            <span className="text-muted text-[13px] leading-snug">{label}</span>
          </li>
        ))}
      </ul>
      {figures.bannedCount > 0 && (
        <p className="text-muted text-sm">
          {t('admin.figures.banned', { count: figures.bannedCount })}
        </p>
      )}

      <section className={CARD}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={SECTION_TITLE}>{t('admin.signUps.title')}</h2>
          <span className="text-muted text-sm">
            {t('admin.signUps.total', { count: signUpTotal })}
          </span>
        </div>
        <ol className="flex h-40 items-end gap-1.5" aria-label={t('admin.signUps.title')}>
          {figures.signUps.map(({ weekStart, count }) => {
            const week = new Date(`${weekStart}T12:00:00`).toLocaleDateString(
              i18n.resolvedLanguage,
              {
                day: 'numeric',
                month: 'short',
              },
            );

            return (
              <li
                key={weekStart}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
              >
                <span className="sr-only">{t('admin.signUps.week', { week, count })}</span>
                <span aria-hidden="true" className="text-[11px] text-muted tabular-nums">
                  {count > 0 ? count : ''}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-full rounded-t-[6px] ${count > 0 ? 'bg-other' : 'bg-raised'}`}
                  style={{ height: `${Math.max(4, (count / highest) * 100)}%` }}
                />
              </li>
            );
          })}
        </ol>
        <div aria-hidden="true" className="flex justify-between text-[11px] text-muted">
          {[figures.signUps[0], figures.signUps.at(-1)].map(
            week =>
              week && (
                <span key={week.weekStart}>
                  {new Date(`${week.weekStart}T12:00:00`).toLocaleDateString(
                    i18n.resolvedLanguage,
                    {
                      day: 'numeric',
                      month: 'short',
                    },
                  )}
                </span>
              ),
          )}
        </div>
      </section>

      <section className={CARD}>
        <h2 className={SECTION_TITLE}>{t('admin.actions.title')}</h2>
        {figures.latestActions.length === 0 ? (
          <p className="text-muted text-sm">{t('admin.actions.none')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {figures.latestActions.map(action => (
              <ActionRow key={action.id} action={action} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ActionRow({ action }: { action: AdminAction }) {
  const { t, i18n } = useTranslation();

  return (
    <li className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
      <span className="text-sm">
        {t(`admin.actions.${action.action}`, {
          admin: action.adminName,
          target: action.targetName,
        })}
      </span>
      <span className="text-muted text-xs">
        {[timeAgo(action.createdAt, new Date(), i18n.resolvedLanguage), action.detail]
          .filter(Boolean)
          .join(' · ')}
      </span>
    </li>
  );
}
