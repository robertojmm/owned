import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { LookupProblem } from '../lookup-problem';

interface LookupNoticeProps {
  problem: LookupProblem;
  onRetry?: () => void;
  children?: ReactNode;
}

export function LookupNotice({ problem, onRetry, children }: LookupNoticeProps) {
  const { t } = useTranslation();

  return (
    <div role="alert" className="rounded-2xl border border-ink/15 bg-surface-deep/60 p-5">
      <p className="font-semibold">{t(`books.problems.${problem}.title`)}</p>
      <p className="mt-1 text-ink/75 text-sm">{t(`books.problems.${problem}.hint`)}</p>
      {onRetry && (
        <button
          type="button"
          className="mt-4 cursor-pointer rounded-full border border-ink/40 px-4 py-2 text-sm hover:bg-ink/10"
          onClick={onRetry}
        >
          {t('common.retry')}
        </button>
      )}
      {children}
    </div>
  );
}
