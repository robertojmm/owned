import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useSession } from '../auth/auth-client';
import { BackButton } from '../components/back-button';
import { GithubMark, REPOSITORY_URL } from '../components/github-mark';
import { Icon, type IconName } from '../components/icon';
import { Logo } from '../components/logo';
import { PageLayout } from '../components/page-layout';
import { PRIVACY_SUMMARY } from '../legal/legal';

const FEATURES = [
  { icon: 'scan', text: 'check' },
  { icon: 'books', text: 'editions' },
  { icon: 'clock', text: 'readings' },
  { icon: 'offline', text: 'offline' },
] as const satisfies readonly { icon: IconName; text: string }[];

export default function AboutPage() {
  const { t } = useTranslation();
  const { data: session } = useSession();

  return (
    <PageLayout hasNavigation={Boolean(session)}>
      <title>{`${t('about.title')} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton fallback={session ? '/more' : '/'} />
      </header>
      <div className="mt-3 flex flex-col gap-[18px]">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-none">
            <span className="sr-only">{t('about.title')}</span>
            <span aria-hidden="true">
              <Logo />
            </span>
          </h1>
          <p className="text-[17px] text-muted leading-relaxed">{t('about.summary')}</p>
        </div>

        <Panel title={t('about.featuresTitle')}>
          <ul className="flex flex-col gap-3.5">
            {FEATURES.map(({ icon, text }) => (
              <li key={text} className="flex gap-3 text-[15px] leading-snug">
                <Icon name={icon} className="mt-px size-5 text-accent" />
                {t(`about.features.${text}`)}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t('about.sourceTitle')}>
          <p className="text-[15px] leading-relaxed">{t('about.source')}</p>
          <a
            href="https://openlibrary.org"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center self-start text-accent text-sm underline underline-offset-4"
          >
            openlibrary.org
          </a>
        </Panel>

        <Panel title={t('about.openSourceTitle')}>
          <p className="text-[15px] leading-relaxed">{t('about.openSource')}</p>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 self-start text-accent text-sm underline underline-offset-4"
          >
            <GithubMark className="size-4" />
            github.com/robertojmm/owned
          </a>
        </Panel>

        <Panel title={t('about.privacyTitle')}>
          <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[15px] leading-snug marker:text-muted">
            {PRIVACY_SUMMARY.map(text => (
              <li key={text}>{t(`about.privacy.${text}`)}</li>
            ))}
          </ul>
          <Link
            to="/legal"
            className="inline-flex min-h-11 items-center self-start text-accent text-sm underline underline-offset-4"
          >
            {t('more.legal')}
          </Link>
        </Panel>

        <Panel title={t('about.avatarsTitle')}>
          <p className="text-[15px] leading-relaxed">{t('about.avatars')}</p>
          <a
            href="https://www.dicebear.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center self-start text-accent text-sm underline underline-offset-4"
          >
            dicebear.com
          </a>
        </Panel>

        <p className="text-[13px] text-muted tabular-nums">
          {t('about.version', { version: __APP_VERSION__ })}
        </p>
      </div>
    </PageLayout>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4">
      <h2 className="font-display font-medium text-[22px]">{title}</h2>
      {children}
    </section>
  );
}
