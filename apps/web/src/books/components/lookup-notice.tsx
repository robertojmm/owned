import { useTranslation } from 'react-i18next';

import { Notice } from '../../components/notice';
import type { LookupProblem } from '../lookup-problem';

interface LookupNoticeProps {
  problem: LookupProblem;
  onRetry?: () => void;
}

export function LookupNotice({ problem, onRetry }: LookupNoticeProps) {
  const { t } = useTranslation();

  return (
    <Notice
      title={t(`books.problems.${problem}.title`)}
      hint={t(`books.problems.${problem}.hint`)}
      onRetry={onRetry}
    />
  );
}
