import { useTranslation } from 'react-i18next';

interface NoticeProps {
  title: string;
  hint: string;
  onRetry?: () => void;
}

export function Notice({ title, hint, onRetry }: NoticeProps) {
  const { t } = useTranslation();

  return (
    <div role="alert" className="rounded-2xl border border-ink/15 bg-surface-deep/60 p-5">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-ink/75 text-sm">{hint}</p>
      {onRetry && (
        <button
          type="button"
          className="mt-4 cursor-pointer rounded-full border border-ink/40 px-4 py-2 text-sm hover:bg-ink/10"
          onClick={onRetry}
        >
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
