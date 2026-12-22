import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';

import { nameOf, useSession } from '../auth/auth-client';
import { useNextPath } from '../auth/next-path';
import { MAIN_BUTTON, OTHER_BUTTON } from '../components/button-styles';
import { PageLayout } from '../components/page-layout';
import { useCreateRecoveryCode } from './api';
import { FreshRecoveryCode } from './components/fresh-recovery-code';

export default function RecoveryCodePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const nextPath = useNextPath();
  const session = useSession();
  const user = session.data?.user;
  const create = useCreateRecoveryCode(user?.id ?? '');
  const goOn = () => navigate(nextPath, { replace: true });

  if (!session.isPending && !user) {
    return <Navigate to="/sign-in" replace />;
  }

  if (create.data) {
    return (
      <FreshRecoveryCode
        title={t('account.saveTitle')}
        intro={t('account.saveIntro')}
        code={create.data.code}
        username={nameOf(user)}
        onDone={goOn}
      />
    );
  }

  return (
    <PageLayout hasNavigation={false}>
      <title>{`${t('account.offerTitle')} · Owned?`}</title>
      <h1 className="mt-14 font-display font-semibold text-[34px] leading-tight">
        {t('account.offerTitle')}
      </h1>
      <p className="mt-2 text-[15px] text-muted leading-relaxed">{t('account.offerIntro')}</p>
      <p className="mt-3 text-[15px] text-muted leading-relaxed">{t('account.offerLater')}</p>
      {create.isError && (
        <p
          role="alert"
          className="mt-5 rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm"
        >
          {t('account.needsConnection')}
        </p>
      )}
      <div className="mt-8 flex flex-col gap-3">
        <button
          type="button"
          className={MAIN_BUTTON}
          disabled={!user || create.isPending}
          aria-busy={create.isPending}
          onClick={() => create.mutate()}
        >
          {t('account.createMine')}
        </button>
        <button type="button" className={OTHER_BUTTON} onClick={goOn}>
          {t('account.notNow')}
        </button>
      </div>
    </PageLayout>
  );
}
