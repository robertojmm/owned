import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { BackButton } from '../../components/back-button';
import { MAIN_BUTTON } from '../../components/button-styles';
import { PageLayout } from '../../components/page-layout';
import { useSession } from '../auth-client';
import type { AuthErrorReason } from '../auth-error';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  nextPath: string;
  error: AuthErrorReason | null;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  nextPath,
  error,
  footer,
  children,
}: AuthLayoutProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();

  if (session) {
    return <Navigate to={nextPath} replace />;
  }

  return (
    <PageLayout hasNavigation={false}>
      <title>{`${title} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton />
      </header>
      <h1 className="mt-6 font-display font-semibold text-[34px] leading-tight">{title}</h1>
      <p className="mt-2 mb-7 text-[15px] text-muted leading-relaxed">{subtitle}</p>
      {children}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm"
        >
          {t(`auth.errors.${error}`)}
        </p>
      )}
      {footer && <p className="mt-auto pt-10 text-center text-[15px] text-muted">{footer}</p>}
    </PageLayout>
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
      className={`mt-2 ${MAIN_BUTTON}`}
    >
      {children}
    </button>
  );
}
