import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { MAIN_BUTTON } from '../../components/button-styles';
import { PageLayout } from '../../components/page-layout';
import { RecoveryCodePanel } from './recovery-code-panel';

interface FreshRecoveryCodeProps {
  title: string;
  intro: ReactNode;
  code: string;
  username: string;
  onDone: () => void;
}

export function FreshRecoveryCode({
  title,
  intro,
  code,
  username,
  onDone,
}: FreshRecoveryCodeProps) {
  const { t } = useTranslation();

  return (
    <PageLayout hasNavigation={false}>
      <title>{`${title} · Owned?`}</title>
      <h1 className="mt-14 font-display font-semibold text-[34px] leading-tight">{title}</h1>
      <p className="mt-2 mb-7 text-[15px] text-muted leading-relaxed">{intro}</p>
      <RecoveryCodePanel code={code} username={username} />
      <button type="button" className={`mt-7 ${MAIN_BUTTON}`} onClick={onDone}>
        {t('account.savedIt')}
      </button>
    </PageLayout>
  );
}
