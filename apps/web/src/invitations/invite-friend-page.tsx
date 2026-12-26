import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { ApiError } from '../api/client';
import { isDemo, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BackButton } from '../components/back-button';
import { MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../components/button-styles';
import { Icon } from '../components/icon';
import { PageLayout } from '../components/page-layout';
import { inviteLinkOf, useCreateInvitation, useInvitationAllowance } from './api';

type Problem = 'tooMany' | 'failed' | 'copyFailed' | 'shareFailed';

export default function InviteFriendPage() {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const user = session.data?.user;
  const allowance = useInvitationAllowance(user?.id ?? '');
  const create = useCreateInvitation(user?.id ?? '');
  const [problem, setProblem] = useState<Problem>();
  const [isCopied, setIsCopied] = useState(false);
  const invitation = create.data;
  const link = invitation && inviteLinkOf(invitation.code);
  const left =
    allowance.data && allowance.data.maxWaiting !== null
      ? Math.max(allowance.data.maxWaiting - allowance.data.waitingCount, 0)
      : undefined;

  if (!session.isPending && !user) {
    return <Navigate to={withNextPath('/sign-in', '/invite-friend')} replace />;
  }

  const invite = () => {
    setProblem(undefined);
    setIsCopied(false);
    create.mutate(undefined, {
      onError: error =>
        setProblem(error instanceof ApiError && error.status === 409 ? 'tooMany' : 'failed'),
    });
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
    } catch {
      setProblem('copyFailed');
    }
  };

  const share = async (url: string) => {
    try {
      await navigator.share({ title: 'Owned?', text: t('invitations.shareText'), url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setProblem('shareFailed');
      }
    }
  };

  return (
    <PageLayout>
      <title>{`${t('invitations.friendTitle')} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton fallback="/more" />
      </header>
      <h1 className="mt-4 font-display font-semibold text-[34px] leading-tight">
        {t('invitations.friendTitle')}
      </h1>
      <p className="mt-2 text-[15px] text-muted leading-relaxed">{t('invitations.friendIntro')}</p>

      {user && isDemo(user) ? (
        <p className="mt-6 rounded-[14px] border border-other/35 bg-other/8 px-4 py-3 text-sm">
          {t('invitations.notInDemo')}
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          {link ? (
            <section
              aria-label={t('invitations.linkLabel')}
              className="flex flex-col gap-3 rounded-[20px] border border-accent/40 bg-accent/8 p-4"
            >
              <p className="font-semibold">{t('invitations.sendIt')}</p>
              <p className="text-muted text-sm leading-relaxed">
                {t('invitations.linkHint', {
                  date: new Date(invitation.expiresAt).toLocaleDateString(i18n.resolvedLanguage, {
                    dateStyle: 'long',
                  }),
                })}
              </p>
              <input
                readOnly
                aria-label={t('invitations.linkLabel')}
                value={link}
                onFocus={event => event.target.select()}
                className="h-10 w-full min-w-0 rounded-[10px] border border-line bg-surface px-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent"
              />
              <div className="flex flex-wrap gap-2">
                {'share' in navigator && (
                  <button
                    type="button"
                    className={`flex-1 ${SMALL_OTHER_BUTTON}`}
                    onClick={() => share(link)}
                  >
                    <Icon name="share" className="size-[18px]" />
                    {t('invitations.share')}
                  </button>
                )}
                <button
                  type="button"
                  className={`flex-1 ${SMALL_OTHER_BUTTON}`}
                  onClick={() => copy(link)}
                >
                  <Icon name={isCopied ? 'check' : 'paste'} className="size-[18px]" />
                  {t(isCopied ? 'account.copied' : 'account.copy')}
                </button>
              </div>
            </section>
          ) : null}

          {allowance.data && left !== 0 && (
            <p className="text-muted text-sm">
              {left === undefined
                ? t('invitations.noLimit', { count: allowance.data.waitingCount })
                : t('invitations.left', { count: left, max: allowance.data.maxWaiting })}
            </p>
          )}

          {left === 0 && problem !== 'tooMany' && (
            <p className="rounded-[14px] border border-other/35 bg-other/8 px-4 py-3 text-sm leading-snug">
              {t('invitations.problems.tooMany')}
            </p>
          )}

          {problem && (
            <p
              role="alert"
              className="rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm leading-snug"
            >
              {t(`invitations.problems.${problem}`)}
            </p>
          )}

          <button
            type="button"
            className={MAIN_BUTTON}
            disabled={!user || create.isPending || left === 0}
            aria-busy={create.isPending}
            onClick={invite}
          >
            <Icon name="link" className="size-[18px]" />
            {t(link ? 'invitations.another' : 'invitations.create')}
          </button>
        </div>
      )}
    </PageLayout>
  );
}
