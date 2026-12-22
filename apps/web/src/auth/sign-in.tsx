import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { TextField } from '../components/text-field';
import { authClient } from './auth-client';
import { AuthLayout, SubmitButton } from './components/auth-layout';
import { PasswordField } from './components/password-field';
import { withNextPath } from './next-path';
import { useAuthForm } from './use-auth-form';

export default function SignIn() {
  const { t } = useTranslation();
  const { error, isSubmitting, nextPath, submit } = useAuthForm();
  const isAccountDeleted = Boolean(useLocation().state?.isAccountDeleted);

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
      {isAccountDeleted && (
        <p
          role="status"
          className="mb-6 rounded-[14px] border border-owned/35 bg-owned/8 px-4 py-3 text-sm"
        >
          {t('auth.accountDeleted')}
        </p>
      )}
      <form className="flex flex-col gap-[18px]" onSubmit={signIn}>
        <TextField
          label={t('auth.username')}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
        />
        <PasswordField label={t('auth.password')} name="password" autoComplete="current-password" />
        <Link
          to="/recover"
          className="-mt-2 self-end text-muted text-sm underline underline-offset-4 hover:text-ink"
        >
          {t('auth.forgotPassword')}
        </Link>
        <SubmitButton isSubmitting={isSubmitting}>{t('auth.signIn')}</SubmitButton>
      </form>
    </AuthLayout>
  );
}
