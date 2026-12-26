import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { useSession } from '../auth/auth-client';
import { BackButton } from '../components/back-button';
import { PageLayout } from '../components/page-layout';
import {
  CONTACT_EMAIL,
  CONTROLLER_NAME,
  LEGAL_UPDATED_ON,
  PRIVACY_SUMMARY,
  REVIEW_RULES,
} from './legal';

const LINK = 'text-accent underline underline-offset-4 break-all';

export default function LegalPage() {
  const { t, i18n } = useTranslation();
  const { data: session } = useSession();
  const { hash } = useLocation();
  const values = { name: CONTROLLER_NAME, email: CONTACT_EMAIL };
  const mail = (
    <a href={`mailto:${CONTACT_EMAIL}`} className={`${LINK} text-[15px]`}>
      {CONTACT_EMAIL}
    </a>
  );

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash]);

  return (
    <PageLayout hasNavigation={Boolean(session)}>
      <title>{`${t('legal.title')} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton fallback={session ? '/more' : '/'} />
      </header>
      <div className="mt-3 flex flex-col gap-[18px]">
        <div className="flex flex-col gap-2">
          <h1 className="font-display font-medium text-[34px] leading-tight">{t('legal.title')}</h1>
          <p className="text-[13px] text-muted">
            {t('legal.updated', {
              date: new Date(LEGAL_UPDATED_ON).toLocaleDateString(i18n.resolvedLanguage, {
                dateStyle: 'long',
              }),
            })}
          </p>
          <p className="text-[17px] text-muted leading-relaxed">{t('legal.intro')}</p>
        </div>

        <Section id="summary" title={t('legal.summaryTitle')}>
          <List items={PRIVACY_SUMMARY.map(key => t(`about.privacy.${key}`))} />
        </Section>

        <Section id="controller" title={t('legal.controller.title')}>
          <Text>{t('legal.controller.who', values)}</Text>
          <Text>{t('legal.controller.contact')}</Text>
          {mail}
        </Section>

        <Section id="data" title={t('legal.data.title')}>
          <List
            items={[
              t('legal.data.account'),
              t('legal.data.library'),
              t('legal.data.suggestions'),
              t('legal.data.invitations'),
              t('legal.data.push'),
              t('legal.data.security'),
              t('legal.data.logs'),
            ]}
          />
          <Text>{t('legal.data.none')}</Text>
        </Section>

        <Section id="retention" title={t('legal.retention.title')}>
          <List
            items={[
              t('legal.retention.account'),
              t('legal.retention.demo'),
              t('legal.retention.invitations'),
              t('legal.retention.ip'),
              t('legal.retention.notices'),
              t('legal.retention.suggestions'),
              t('legal.retention.sync'),
              t('legal.retention.reports'),
              t('legal.retention.device'),
            ]}
          />
        </Section>

        <Section id="processors" title={t('legal.processors.title')}>
          <List
            items={[
              t('legal.processors.vercel'),
              t('legal.processors.neon'),
              t('legal.processors.upstash'),
              t('legal.processors.push'),
              t('legal.processors.openLibrary'),
            ]}
          />
          <Text>{t('legal.processors.transfers')}</Text>
        </Section>

        <Section id="cookies" title={t('legal.cookies.title')}>
          <Text>{t('legal.cookies.session')}</Text>
          <Text>{t('legal.cookies.device')}</Text>
          <Text>{t('legal.cookies.none')}</Text>
        </Section>

        <Section id="rights" title={t('legal.rights.title')}>
          <Text>{t('legal.rights.list')}</Text>
          <Text>{t('legal.rights.yourself', values)}</Text>
          <Text>{t('legal.rights.authority')}</Text>
          <a
            href="https://www.aepd.es"
            target="_blank"
            rel="noreferrer"
            className={`${LINK} text-sm`}
          >
            aepd.es
          </a>
          <Text>{t('legal.rights.security')}</Text>
        </Section>

        <Section id="terms" title={t('legal.terms.title')}>
          <Text>{t('legal.terms.service')}</Text>
          <Text>{t('legal.terms.age')}</Text>
          <Text>{t('legal.terms.account')}</Text>
          <Text>{t('legal.terms.reviews')}</Text>
          <Text>{t('legal.terms.suggestions')}</Text>
          <Text>{t('legal.terms.bans')}</Text>
        </Section>

        <Section id="reviews" title={t('legal.reviews.title')}>
          <Text>{t('legal.reviews.intro')}</Text>
          <List items={REVIEW_RULES.map(rule => t(`legal.rules.${rule}`))} />
        </Section>

        <Section id="moderation" title={t('legal.moderation.title')}>
          <Text>{t('legal.moderation.reports')}</Text>
          <Text>{t('legal.moderation.notice')}</Text>
          <Text>{t('legal.moderation.appeal', values)}</Text>
          <Text>{t('legal.moderation.illegal')}</Text>
        </Section>

        <Section id="changes" title={t('legal.changes.title')}>
          <Text>{t('legal.changes.text')}</Text>
        </Section>
      </div>
    </PageLayout>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className="flex scroll-mt-4 flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <h2 className="font-display font-medium text-[22px]">{title}</h2>
      {children}
    </section>
  );
}

function Text({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-relaxed">{children}</p>;
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[15px] leading-snug marker:text-muted">
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
