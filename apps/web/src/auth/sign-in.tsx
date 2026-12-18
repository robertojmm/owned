import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { TextField } from '../components/text-field';
import { authClient } from './auth-client';
import { AuthLayout, SubmitButton } from './components/auth-layout';
import { PasswordField } from './components/password-field';
import { withNextPath } from './next-path';
import { useAuthForm } from './use-auth-form';

export default function SignIn() {
  const { t } = useTranslation();
  const { error, isSubmitting, nextPath, submit } = useAuthForm();

  const signIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    submit(() =>
      authClient.signIn.username({
        username: String(form.get('username')),
        password: String(form.get('password')),
      }),
    );
  };

  return (
    <AuthLayout
      title={t('auth.signInTitle')}
      subtitle={t('auth.signInSubtitle')}
      nextPath={nextPath}
      error={error}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <Link
            to={withNextPath('/sign-up', nextPath)}
            className="font-semibold text-accent underline underline-offset-4"
          >
            {t('auth.signUpLink')}
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-[18px]" onSubmit={signIn}>
        <TextField
          label={t('auth.username')}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
        />
        <PasswordField label={t('auth.password')} name="password" autoComplete="current-password" />
        <SubmitButton isSubmitting={isSubmitting}>{t('auth.signIn')}</SubmitButton>
      </form>
    </AuthLayout>
  );
}
