import { useTranslation } from 'react-i18next';

import { SMALL_OTHER_BUTTON } from './button-styles';

interface NoticeProps {
  title: string;
  hint: string;
  onRetry?: () => void;
}

export function Notice({ title, hint, onRetry }: NoticeProps) {
  const { t } = useTranslation();

  return (
    <div role="alert" className="rounded-[20px] border border-line bg-surface p-5">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted text-sm leading-relaxed">{hint}</p>
      {onRetry && (
        <button type="button" className={`mt-4 ${SMALL_OTHER_BUTTON}`} onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
