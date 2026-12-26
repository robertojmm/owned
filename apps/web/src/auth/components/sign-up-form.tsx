import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';
import { TextField } from '../../components/text-field';
import { SubmitButton } from './auth-layout';
import { PasswordField } from './password-field';

interface SignUpFormProps {
  isSubmitting: boolean;
  onSubmit: (account: { username: string; password: string }) => void;
}

export function SignUpForm({ isSubmitting, onSubmit }: SignUpFormProps) {
  const { t } = useTranslation();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    onSubmit({ username: String(form.get('username')), password: String(form.get('password')) });
  };

  return (
    <form className="flex flex-col gap-[18px]" onSubmit={submit}>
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
  );
}
