import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';

import { LanguagePicker } from '../../i18n/language-picker';
import { useSession } from '../auth-client';
import type { AuthErrorReason } from '../auth-error';

interface AuthLayoutProps {
  title: string;
  nextPath: string;
  error: AuthErrorReason | null;
  footer: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ title, nextPath, error, footer, children }: AuthLayoutProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();

  if (session) {
    return <Navigate to={nextPath} replace />;
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-16">
      <title>{`${title} · Owned?`}</title>

      <LanguagePicker className="absolute top-3 right-3" />

      <Link to="/" className="mb-8 font-display text-4xl tracking-tight">
        Owned<span className="text-accent">?</span>
      </Link>

      <main className="w-full max-w-sm rounded-3xl border border-ink/15 bg-surface-deep/60 p-6 shadow-xl sm:p-8">
        <h1 className="mb-6 font-display text-3xl">{title}</h1>
        {children}
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-950/60 px-4 py-3 text-red-100 text-sm">
            {t(`auth.errors.${error}`)}
          </p>
        )}
      </main>

      <p className="mt-6 text-ink/80">{footer}</p>
    </div>
  );
}

export function SubmitButton({
  isSubmitting,
  children,
}: {
  isSubmitting: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={isSubmitting}
      aria-busy={isSubmitting}
      className="mt-2 cursor-pointer rounded-full bg-accent px-6 py-3 font-semibold text-surface-deep shadow hover:brightness-110 disabled:opacity-60"
    >
      {children}
    </button>
  );
}
