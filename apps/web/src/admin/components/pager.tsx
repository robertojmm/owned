import { useTranslation } from 'react-i18next';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pager({ page, pageSize, total, onChange }: PagerProps) {
  const { t } = useTranslation();
  const last = Math.max(1, Math.ceil(total / pageSize));

  if (total <= pageSize) {
    return null;
  }

  return (
    <nav aria-label={t('admin.pages')} className="flex items-center justify-between gap-3">
      <button
        type="button"
        className={SMALL_OTHER_BUTTON}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        {t('admin.previous')}
      </button>
      <span className="text-muted text-sm tabular-nums">
        {t('admin.range', {
          from: (page - 1) * pageSize + 1,
          to: Math.min(page * pageSize, total),
          total,
        })}
      </span>
      <button
        type="button"
        className={SMALL_OTHER_BUTTON}
        disabled={page >= last}
        onClick={() => onChange(page + 1)}
      >
        {t('admin.next')}
      </button>
    </nav>
  );
}
