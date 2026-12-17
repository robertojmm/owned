import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { TextField } from '../components/text-field';
import { authClient } from './auth-client';
import { AuthLayout, SubmitButton } from './components/auth-layout';
import { withNextPath } from './next-path';
import { useAuthForm } from './use-auth-form';

export default function SignUp() {
  const { t } = useTranslation();
  const { error, isSubmitting, nextPath, submit, fail } = useAuthForm();

  const signUp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username'));
    const password = String(form.get('password'));

    if (password !== form.get('repeatedPassword')) {
      fail('passwordsDiffer');
      return;
    }

    submit(() =>
      authClient.signUp.email({
        username,
        name: username,
        // Not asked for: the API puts one that does not exist.
        email: '',
        password,
      }),
    );
  };

  return (
    <AuthLayout
      title={t('auth.signUpTitle')}
      nextPath={nextPath}
      error={error}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link
            to={withNextPath('/sign-in', nextPath)}
            className="text-accent underline underline-offset-4"
          >
            {t('auth.signIn')}
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={signUp}>
        <TextField
          label={t('auth.username')}
          hint={t('auth.usernameHint')}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
        />
        <TextField
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
        />
        <TextField
          label={t('auth.repeatPassword')}
          name="repeatedPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
        />
        <SubmitButton isSubmitting={isSubmitting}>{t('auth.signUp')}</SubmitButton>
        <p className="text-ink/60 text-xs">{t('auth.privacyNote')}</p>
      </form>
    </AuthLayout>
  );
}
