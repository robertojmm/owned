import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { authClient } from '../auth/auth-client';
import { AuthLayout, SubmitButton } from '../auth/components/auth-layout';
import { PasswordField } from '../auth/components/password-field';
import { TextField } from '../components/text-field';
import { type RecoveryProblem, recoverAccount, recoveryProblemOf } from './api';
import { FreshRecoveryCode } from './components/fresh-recovery-code';

export default function RecoverPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [problem, setProblem] = useState<RecoveryProblem>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recovered, setRecovered] = useState<{ username: string; code: string }>();

  if (recovered) {
    return (
      <FreshRecoveryCode
        title={t('account.recoveredTitle')}
        intro={t('account.recoveredIntro')}
        code={recovered.code}
        username={recovered.username}
        onDone={() => navigate('/', { replace: true })}
      />
    );
  }

  const recover = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username')).trim();
    const newPassword = String(form.get('newPassword'));

    setProblem(undefined);
    setIsSubmitting(true);

    try {
      const { code } = await recoverAccount({
        username,
        code: String(form.get('code')),
        newPassword,
      });

      setRecovered({ username, code });
      await authClient.signIn.username({ username, password: newPassword });
    } catch (error) {
      setProblem(recoveryProblemOf(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title={t('account.recoverTitle')}
      subtitle={t('account.recoverSubtitle')}
      nextPath="/"
      error={null}
      footer={
        <Link to="/sign-in" className="font-semibold text-accent underline underline-offset-4">
          {t('account.backToSignIn')}
        </Link>
      }
    >
      <form className="flex flex-col gap-[18px]" onSubmit={recover}>
        <TextField
          label={t('auth.username')}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
        />
        <TextField
          label={t('account.recoveryCode')}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={64}
        />
        <PasswordField
          label={t('account.newPassword')}
          hint={t('auth.passwordHint')}
          name="newPassword"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
        />
        <SubmitButton isSubmitting={isSubmitting}>{t('account.recover')}</SubmitButton>
      </form>
      {problem && (
        <p
          role="alert"
          className="mt-4 rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm"
        >
          {t(`account.recoveryProblems.${problem}`)}
        </p>
      )}
      <p className="mt-6 text-muted text-sm leading-relaxed">{t('account.noCodeNoWay')}</p>
    </AuthLayout>
  );
}
