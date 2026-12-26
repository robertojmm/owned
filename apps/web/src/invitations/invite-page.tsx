import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import type { AuthErrorReason } from '../auth/auth-error';
import { AuthLayout } from '../auth/components/auth-layout';
import { SignUpForm } from '../auth/components/sign-up-form';
import { reasonOfInvitationError, signUpWithInvitation, useInvitationStatus } from './api';
import { NeedsInvitation } from './components/needs-invitation';

const AFTER_SIGN_UP = '/account/recovery-code';

export default function InvitePage() {
  const { t } = useTranslation();
  const code = useParams().code ?? '';
  const status = useInvitationStatus(code);
  const [error, setError] = useState<AuthErrorReason | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isClosed = error === 'invitationClosed' || status.data?.isOpen === false;

  const signUp = async (account: { username: string; password: string }) => {
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await signUpWithInvitation({ code, ...account });

      if (!response.error) {
        window.location.assign(AFTER_SIGN_UP);
        return;
      }

      setError(reasonOfInvitationError(response.error));
    } catch {
      setError('unexpected');
    }

    setIsSubmitting(false);
  };

  return (
    <AuthLayout
      title={t(isClosed ? 'invitations.closedTitle' : 'invitations.title')}
      subtitle={t(isClosed ? 'invitations.closedSubtitle' : 'invitations.subtitle')}
      nextPath="/"
      error={isClosed ? null : error}
      footer={
        !isClosed && (
          <>
            {t('auth.haveAccount')}{' '}
            <Link to="/sign-in" className="font-semibold text-accent underline underline-offset-4">
              {t('auth.signInLink')}
            </Link>
          </>
        )
      }
    >
      {status.isPending ? (
        <p className="text-muted">{t('invitations.checking')}</p>
      ) : status.isError ? (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm">
            {t('invitations.checkFailed')}
          </p>
          <button
            type="button"
            className="cursor-pointer font-semibold text-accent underline underline-offset-4"
            onClick={() => status.refetch()}
          >
            {t('common.retry')}
          </button>
        </div>
      ) : isClosed ? (
        <NeedsInvitation reason={t('invitations.closed')} nextPath="/" />
      ) : (
        <SignUpForm isSubmitting={isSubmitting} onSubmit={signUp} />
      )}
    </AuthLayout>
  );
}
