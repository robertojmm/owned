import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../components/icon';
import { TextField } from '../components/text-field';
import { authClient } from './auth-client';
import { AuthLayout, SubmitButton } from './components/auth-layout';
import { PasswordField } from './components/password-field';
import { withNextPath } from './next-path';
import { useAuthForm } from './use-auth-form';

export default function SignUp() {
  const { t } = useTranslation();
  const { error, isSubmitting, nextPath, submit } = useAuthForm();

  const afterSignUp = withNextPath('/account/recovery-code', nextPath);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const signUp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username'));

    setHasSubmitted(true);

    submit(
      () =>
        authClient.signUp.email({
          username,
          name: username,
          email: '',
          password: String(form.get('password')),
        }),
      afterSignUp,
    );
  };

  return (
    <AuthLayout
      title={t('auth.signUpTitle')}
      subtitle={t('auth.signUpSubtitle')}
      nextPath={hasSubmitted ? afterSignUp : nextPath}
      error={error}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link
            to={withNextPath('/sign-in', nextPath)}
            className="font-semibold text-accent underline underline-offset-4"
          >
            {t('auth.signInLink')}
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-[18px]" onSubmit={signUp}>
        <TextField
          label={t('auth.username')}
          hint={t('auth.usernameHint')}
          placeholder={t('auth.usernamePlaceholder')}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
        />
        <PasswordField
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          name="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
        />
        <p className="flex gap-2.5 rounded-[14px] border border-other/35 bg-other/8 px-4 py-3 text-sm leading-snug">
          <Icon name="info" className="mt-0.5 size-4 shrink-0 text-other" />
          {t('auth.noRecovery')}
        </p>
        <SubmitButton isSubmitting={isSubmitting}>{t('auth.signUp')}</SubmitButton>
        <p className="text-muted text-xs leading-relaxed">
          {t('auth.privacyNote')} {t('auth.legalLink')}{' '}
          <Link to="/legal" className="text-accent underline underline-offset-4">
            {t('more.legal')}
          </Link>
          .
        </p>
      </form>
    </AuthLayout>
  );
}
