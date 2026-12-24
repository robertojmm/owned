import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { MAIN_BUTTON, OTHER_BUTTON } from '../components/button-styles';
import { GithubMark, REPOSITORY_URL } from '../components/github-mark';
import { Icon, type IconName } from '../components/icon';
import { Logo } from '../components/logo';
import { StartDemoButton } from '../demo/components/start-demo-button';

type Feature = 'check' | 'collection' | 'year' | 'social' | 'wishes';

const FEATURES: { name: Feature; icon: IconName }[] = [
  { name: 'check', icon: 'scan' },
  { name: 'collection', icon: 'offline' },
  { name: 'year', icon: 'books' },
  { name: 'social', icon: 'user' },
  { name: 'wishes', icon: 'heart' },
];

export function Landing() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'es';
  const shot = (name: string) => `/landing/${language}/${name}.webp`;

  return (
    <div className="min-h-dvh">
      <title>{`Owned? · ${t('landing.title')}`}</title>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 lg:px-10">
        <Logo className="text-[26px]" />
        <Link
          to="/sign-in"
          className="flex min-h-11 items-center px-2 font-semibold text-[15px] hover:text-accent"
        >
          {t('welcome.signIn')}
        </Link>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-20 px-5 pb-16 lg:gap-28 lg:px-10">
        <section className="grid items-center gap-10 pt-4 lg:grid-cols-[1.1fr_0.9fr] lg:pt-10">
          <div className="flex flex-col gap-6">
            <p className="font-semibold text-accent text-sm uppercase tracking-[0.14em]">
              {t('landing.eyebrow')}
            </p>
            <h1 className="font-display font-medium text-[40px] leading-[1.05] tracking-[-0.02em] lg:text-[60px]">
              {t('welcome.headline')}
            </h1>
            <p className="max-w-xl text-[17px] text-muted leading-relaxed lg:text-[19px]">
              {t('landing.intro')}
            </p>
            <Actions />
          </div>
          <Phone src={shot('home')} alt={t('landing.shots.home')} isLarge />
        </section>
        {FEATURES.map(({ name, icon }, index) => (
          <section
            key={name}
            className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16"
            aria-labelledby={`feature-${name}`}
          >
            <div className={`flex flex-col gap-4 ${index % 2 ? 'lg:order-2' : ''}`}>
              <span className="flex size-12 items-center justify-center rounded-[16px] bg-accent/12 text-accent">
                <Icon name={icon} className="size-6" />
              </span>
              <h2
                id={`feature-${name}`}
                className="font-display font-medium text-[30px] leading-[1.1] lg:text-[40px]"
              >
                {t(`landing.features.${name}.title`)}
              </h2>
              <p className="max-w-lg text-[16px] text-muted leading-relaxed lg:text-[18px]">
                {t(`landing.features.${name}.text`)}
              </p>
            </div>
            <Phone src={shot(name)} alt={t(`landing.shots.${name}`)} />
          </section>
        ))}
        <section className="flex flex-col items-center gap-6 rounded-[28px] border border-line bg-surface px-6 py-12 text-center lg:py-16">
          <h2 className="max-w-2xl font-display font-medium text-[32px] leading-[1.1] lg:text-[44px]">
            {t('landing.cta.title')}
          </h2>
          <p className="max-w-xl text-[16px] text-muted leading-relaxed">{t('landing.cta.text')}</p>
          <Actions isCentered />
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-line border-t px-5 py-6 text-muted text-sm lg:px-10">
        <span>{t('landing.footer', { version: __APP_VERSION__ })}</span>
        <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-accent underline underline-offset-4 hover:brightness-110"
          >
            <GithubMark className="size-4" />
            {t('landing.sourceCode')}
          </a>
          <Link
            to="/about"
            className="text-accent underline underline-offset-4 hover:brightness-110"
          >
            {t('more.about')}
          </Link>
          <Link
            to="/legal"
            className="text-accent underline underline-offset-4 hover:brightness-110"
          >
            {t('more.legal')}
          </Link>
        </span>
      </footer>
    </div>
  );
}

function Actions({ isCentered = false }: { isCentered?: boolean }) {
  const { t } = useTranslation();

  return (
    <div className={`flex w-full max-w-md flex-col gap-3 ${isCentered ? 'items-stretch' : ''}`}>
      <StartDemoButton className={MAIN_BUTTON} />
      <Link to="/sign-up" className={OTHER_BUTTON}>
        {t('welcome.signUp')}
      </Link>
      <p className="text-[13px] text-muted">{t('landing.demoHint')}</p>
    </div>
  );
}

function Phone({ src, alt, isLarge = false }: { src: string; alt: string; isLarge?: boolean }) {
  return (
    <div className="flex justify-center">
      <img
        src={src}
        alt={alt}
        loading={isLarge ? 'eager' : 'lazy'}
        width={390}
        height={780}
        className={`aspect-[1/2] w-full rounded-[32px] border-[6px] border-raised bg-surface object-cover object-top shadow-[0_30px_60px_rgba(0,0,0,0.45)] ${
          isLarge ? 'max-w-[320px] lg:max-w-[360px]' : 'max-w-[280px] lg:max-w-[320px]'
        }`}
      />
    </div>
  );
}
