import { type FormEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';

import { authClient, isAdmin, isDemo, nameOf, signOut, useSession } from '../auth/auth-client';
import { PasswordField } from '../auth/components/password-field';
import { withNextPath } from '../auth/next-path';
import { BackButton } from '../components/back-button';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../components/button-styles';
import { Icon, type IconName } from '../components/icon';
import { PageLayout } from '../components/page-layout';
import { forgetDevice, queryClient } from '../device';
import { PushSection } from '../notifications/components/push-section';
import { forgetProfile } from '../profile/remembered-profile';
import { useIsOnline } from '../pwa/use-is-online';
import { SoundSection } from '../sounds/components/sound-section';
import {
  downloadExport,
  type ExportFormat,
  useCreateRecoveryCode,
  useRecoveryCodeStatus,
} from './api';
import { RecoveryCodePanel } from './components/recovery-code-panel';

const DANGER_BUTTON =
  'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-wanted px-5 font-semibold text-sm text-surface-deep hover:brightness-110 disabled:cursor-default disabled:opacity-60';
const ALERT = 'rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm leading-snug';
const DONE = 'rounded-[14px] border border-owned/35 bg-owned/8 px-4 py-3 text-sm leading-snug';

type AuthProblem =
  | 'wrongPassword'
  | 'invalidPassword'
  | 'adminCannotLeave'
  | 'tooManyAttempts'
  | 'unexpected';

function authProblemOf(error: { code?: string; status: number }): AuthProblem {
  if (error.code === 'INVALID_PASSWORD') {
    return 'wrongPassword';
  }
  if (error.code === 'PASSWORD_TOO_SHORT' || error.code === 'PASSWORD_TOO_LONG') {
    return 'invalidPassword';
  }
  if (error.code === 'ADMINS_CANNOT_BE_DELETED') {
    return 'adminCannotLeave';
  }

  return error.status === 429 ? 'tooManyAttempts' : 'unexpected';
}

export default function AccountPage() {
  const { t } = useTranslation();
  const session = useSession();
  const isOnline = useIsOnline();
  const [isLeaving, setIsLeaving] = useState(false);
  const user = session.data?.user;

  if (!session.isPending && !user) {
    return (
      <Navigate
        to={isLeaving ? '/sign-in' : withNextPath('/sign-in', '/account')}
        state={isLeaving ? { isAccountDeleted: true } : undefined}
        replace
      />
    );
  }

  return (
    <PageLayout>
      <title>{`${t('account.title')} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton fallback="/more" />
      </header>
      <h1 className="mt-3 font-display font-semibold text-[34px] leading-tight lg:text-[40px]">
        {t('account.title')}
      </h1>
      {!isOnline && <p className={`mt-4 ${ALERT}`}>{t('account.needsConnection')}</p>}
      {user && isDemo(user) && (
        <div className="mt-5 flex flex-col gap-4">
          <DemoSection userId={user.id} />
          <SoundSection />
        </div>
      )}
      {user && !isDemo(user) && (
        <div className="mt-5 flex flex-col gap-4">
          <PushSection isOnline={isOnline} />
          <SoundSection />
          <PasswordSection isOnline={isOnline} />
          <RecoverySection userId={user.id} username={nameOf(user)} isOnline={isOnline} />
          <ExportSection isOnline={isOnline} />
          <DeleteSection
            userId={user.id}
            isAdmin={isAdmin(user)}
            isOnline={isOnline}
            onLeave={() => setIsLeaving(true)}
          />
        </div>
      )}
    </PageLayout>
  );
}

function Section({
  icon,
  title,
  isDanger = false,
  children,
}: {
  icon: IconName;
  title: string;
  isDanger?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`flex flex-col gap-3 rounded-[20px] border bg-surface p-4 ${isDanger ? 'border-wanted/40' : 'border-line'}`}
    >
      <h2
        className={`flex items-center gap-2.5 font-semibold text-[17px] ${isDanger ? 'text-wanted' : ''}`}
      >
        <Icon name={icon} className="size-5" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function DemoSection({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isLeaving, setIsLeaving] = useState(false);

  const leave = async (destination: string) => {
    setIsLeaving(true);

    if (await signOut(userId)) {
      navigate(destination, { replace: true });
    } else {
      setIsLeaving(false);
    }
  };

  return (
    <Section icon="shield" title={t('demo.account.title')}>
      <p className="text-[15px] text-muted leading-relaxed">{t('demo.account.hint')}</p>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={isLeaving}
          onClick={() => leave('/sign-up')}
          className={SMALL_MAIN_BUTTON}
        >
          {t('demo.signUp')}
        </button>
        <button
          type="button"
          disabled={isLeaving}
          onClick={() => leave('/')}
          className={SMALL_OTHER_BUTTON}
        >
          {t('demo.leave')}
        </button>
      </div>
    </Section>
  );
}

function PasswordSection({ isOnline }: { isOnline: boolean }) {
  const { t } = useTranslation();
  const [problem, setProblem] = useState<AuthProblem>();
  const [isChanged, setIsChanged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const change = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);

    setProblem(undefined);
    setIsChanged(false);
    setIsSubmitting(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword: String(fields.get('currentPassword')),
        newPassword: String(fields.get('newPassword')),
        revokeOtherSessions: true,
      });

      if (error) {
        setProblem(authProblemOf(error));
      } else {
        form.reset();
        setIsChanged(true);
      }
    } catch {
      setProblem('unexpected');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Section icon="key" title={t('account.passwordTitle')}>
      <form className="flex flex-col gap-4" onSubmit={change}>
        <PasswordField
          label={t('account.currentPassword')}
          name="currentPassword"
          autoComplete="current-password"
        />
        <PasswordField
          label={t('account.newPassword')}
          hint={t('account.newPasswordHint')}
          name="newPassword"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
        />
        <button
          type="submit"
          className={`self-start ${SMALL_MAIN_BUTTON}`}
          disabled={!isOnline || isSubmitting}
          aria-busy={isSubmitting}
        >
          {t('account.changePassword')}
        </button>
      </form>
      {problem && (
        <p role="alert" className={ALERT}>
          {t(`account.problems.${problem}`)}
        </p>
      )}
      {isChanged && (
        <p role="status" className={DONE}>
          {t('account.passwordChanged')}
        </p>
      )}
    </Section>
  );
}

function RecoverySection({
  userId,
  username,
  isOnline,
}: {
  userId: string;
  username: string;
  isOnline: boolean;
}) {
  const { t, i18n } = useTranslation();
  const status = useRecoveryCodeStatus(userId);
  const create = useCreateRecoveryCode(userId);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const code = !isHidden ? create.data?.code : undefined;

  const makeNew = () => {
    setIsConfirming(false);
    setIsHidden(false);
    create.mutate();
  };

  return (
    <Section icon="shield" title={t('account.recoveryTitle')}>
      <p className="text-muted text-sm leading-relaxed">{t('account.recoveryWhat')}</p>
      {status.isError && <p className={ALERT}>{t('account.needsConnection')}</p>}
      {status.data && !status.data.hasCode && <p className={ALERT}>{t('account.noCodeYet')}</p>}
      {status.data?.hasCode && status.data.createdAt && !code && (
        <p className="text-sm">
          {t('account.hasCodeSince', {
            date: new Date(status.data.createdAt).toLocaleDateString(i18n.resolvedLanguage, {
              dateStyle: 'long',
            }),
          })}
        </p>
      )}
      {code && (
        <>
          <RecoveryCodePanel code={code} username={username} />
          <button
            type="button"
            className={`self-start ${SMALL_OTHER_BUTTON}`}
            onClick={() => setIsHidden(true)}
          >
            {t('account.savedItShort')}
          </button>
        </>
      )}
      {isConfirming && <p className={ALERT}>{t('account.replaceWarning')}</p>}
      {create.isError && (
        <p role="alert" className={ALERT}>
          {t('account.problems.unexpected')}
        </p>
      )}
      {status.data && !code && (
        <div className="flex flex-wrap gap-2">
          {status.data.hasCode && !isConfirming && (
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              disabled={!isOnline}
              onClick={() => setIsConfirming(true)}
            >
              {t('account.createAnother')}
            </button>
          )}
          {(!status.data.hasCode || isConfirming) && (
            <button
              type="button"
              className={SMALL_MAIN_BUTTON}
              disabled={!isOnline || create.isPending}
              aria-busy={create.isPending}
              onClick={makeNew}
            >
              {t(isConfirming ? 'account.confirmAnother' : 'account.createCode')}
            </button>
          )}
          {isConfirming && (
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              onClick={() => setIsConfirming(false)}
            >
              {t('common.cancel')}
            </button>
          )}
        </div>
      )}
    </Section>
  );
}

function ExportSection({ isOnline }: { isOnline: boolean }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<ExportFormat>();
  const [hasFailed, setHasFailed] = useState(false);

  const download = async (format: ExportFormat) => {
    setBusy(format);
    setHasFailed(false);

    try {
      await downloadExport(format);
    } catch {
      setHasFailed(true);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <Section icon="download" title={t('account.exportTitle')}>
      <p className="text-muted text-sm leading-relaxed">{t('account.exportWhat')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {(['csv', 'json'] as const).map(format => (
          <button
            key={format}
            type="button"
            className="flex cursor-pointer flex-col items-start gap-0.5 rounded-[14px] border border-line px-4 py-3 text-left text-sm hover:bg-ink/5 disabled:cursor-default disabled:opacity-60"
            disabled={!isOnline || busy !== undefined}
            aria-busy={busy === format}
            onClick={() => download(format)}
          >
            <span className="font-semibold">{t(`account.export.${format}`)}</span>
            <span className="font-normal text-muted text-xs">
              {t(`account.export.${format}Hint`)}
            </span>
          </button>
        ))}
      </div>
      {hasFailed && (
        <p role="alert" className={ALERT}>
          {t('account.exportFailed')}
        </p>
      )}
    </Section>
  );
}

function DeleteSection({
  userId,
  isAdmin,
  isOnline,
  onLeave,
}: {
  userId: string;
  isAdmin: boolean;
  isOnline: boolean;
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [problem, setProblem] = useState<AuthProblem>();

  const remove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));

    setProblem(undefined);
    setIsSubmitting(true);
    onLeave();

    try {
      const { error } = await authClient.deleteUser({ password });

      if (error) {
        setProblem(authProblemOf(error));
        setIsSubmitting(false);

        return;
      }
      forgetProfile(localStorage, userId);
      await forgetDevice(userId).catch(console.error);
      queryClient.clear();
    } catch {
      setProblem('unexpected');
      setIsSubmitting(false);
    }
  };

  return (
    <Section icon="trash" title={t('account.deleteTitle')} isDanger>
      {isAdmin ? (
        <p className="text-muted text-sm leading-relaxed">{t('account.adminStays')}</p>
      ) : (
        <>
          <p className="text-muted text-sm leading-relaxed">{t('account.deleteWhat')}</p>
          {!isConfirming ? (
            <button
              type="button"
              className={`self-start ${SMALL_OTHER_BUTTON} border-wanted/50 text-wanted`}
              disabled={!isOnline}
              onClick={() => setIsConfirming(true)}
            >
              {t('account.deleteStart')}
            </button>
          ) : (
            <form className="flex flex-col gap-4" onSubmit={remove}>
              <p className={ALERT}>{t('account.deleteWarning')}</p>
              <PasswordField
                label={t('account.passwordToConfirm')}
                name="password"
                autoComplete="current-password"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className={DANGER_BUTTON}
                  disabled={!isOnline || isSubmitting}
                  aria-busy={isSubmitting}
                >
                  {t('account.deleteForGood')}
                </button>
                <button
                  type="button"
                  className={SMALL_OTHER_BUTTON}
                  onClick={() => {
                    setIsConfirming(false);
                    setProblem(undefined);
                  }}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          )}
          {problem && (
            <p role="alert" className={ALERT}>
              {t(`account.problems.${problem}`)}
            </p>
          )}
        </>
      )}
    </Section>
  );
}
