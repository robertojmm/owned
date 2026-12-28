import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { MAIN_BUTTON, OTHER_BUTTON } from '../components/button-styles';
import { GithubMark, REPOSITORY_URL } from '../components/github-mark';
import { Icon, type IconName } from '../components/icon';
import { Logo } from '../components/logo';
import { StartDemoButton } from '../demo/components/start-demo-button';
import { BookWall, COVER_COUNT, coverUrl } from './components/book-wall';

type Feature = 'check' | 'collection' | 'year' | 'social' | 'wishes';

const FEATURES: { name: Feature; glow: string }[] = [
  { name: 'check', glow: 'rgba(111,219,162,0.18)' },
  { name: 'collection', glow: 'rgba(255,90,54,0.18)' },
  { name: 'year', glow: 'rgba(245,184,74,0.18)' },
  { name: 'social', glow: 'rgba(111,219,162,0.18)' },
  { name: 'wishes', glow: 'rgba(255,138,112,0.2)' },
];

const TICKER = ['scan', 'offline', 'year', 'readers', 'wishes'] as const;

const SHELF = Array.from({ length: 16 }, (_, index) => ({
  id: `shelf-${index}`,
  number: ((index * 7) % COVER_COUNT) + 1,
}));

export function Landing() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'es';
  const shot = (name: string) => `/landing/${language}/${name}.webp`;

  return (
    <div className="landing min-h-dvh overflow-x-clip">
      <title>{`Owned? · ${t('landing.title')}`}</title>
      <main>
        <section className="relative flex flex-col lg:min-h-[880px]">
          <BookWall language={language} />
          <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 lg:px-10 lg:py-5">
            <Logo className="text-[26px]" />
            <Link
              to="/sign-in"
              className="flex min-h-11 items-center px-2 font-semibold text-[15px] hover:text-accent"
            >
              {t('welcome.signIn')}
            </Link>
          </header>
          <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-stretch gap-12 px-5 pt-3 pb-14 lg:flex-row lg:items-center lg:gap-14 lg:px-10 lg:pt-6 lg:pb-18">
            <div className="flex min-w-0 flex-col gap-6 lg:flex-[1.15]">
              <p className="font-semibold text-accent text-sm uppercase tracking-[0.14em] [animation:landing-rise_0.7s_ease-out_both]">
                {t('landing.eyebrow')}
              </p>
              <h1 className="font-display font-medium text-[44px] leading-[1.04] tracking-[-0.025em] [animation:landing-rise_0.8s_0.1s_cubic-bezier(.2,.8,.2,1)_both] lg:text-[68px] lg:leading-[1.02]">
                {t('landing.headlineStart')}
                <span className="box-decoration-clone bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_0.08em] bg-[position:0_92%] bg-no-repeat text-owned [animation:landing-underline_0.9s_1s_cubic-bezier(.2,.8,.2,1)_both]">
                  {t('landing.headlineHighlight')}
                </span>
                {t('landing.headlineEnd')}
              </h1>
              <p className="max-w-xl text-[#c9c4ba] text-[17px] leading-relaxed [animation:landing-rise_0.8s_0.5s_ease-out_both] lg:text-[19px]">
                {t('landing.intro')}
              </p>
              <div className="[animation:landing-rise_0.8s_0.7s_ease-out_both]">
                <Actions />
              </div>
            </div>
            <HeroPhone src={shot('home')} alt={t('landing.shots.home')} />
          </div>
        </section>

        <div
          aria-hidden="true"
          className="overflow-hidden border-line border-y bg-[#16171c] py-3.5 lg:py-4.5"
        >
          <div className="flex w-max [animation:landing-ticker_38s_linear_infinite]">
            {[...TICKER, ...TICKER].map((word, index) => (
              <span
                key={`${word}-${index < TICKER.length ? 'first' : 'second'}`}
                className="flex items-center gap-5 whitespace-nowrap pr-5 font-display text-[#d8d3c9] text-[20px] italic lg:gap-7 lg:pr-7 lg:text-[26px]"
              >
                {t(`landing.ticker.${word}`)}
                <span className="size-2 rounded-full bg-accent" />
              </span>
            ))}
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl flex-col gap-22 px-5 pt-18 pb-6 lg:gap-36 lg:px-10 lg:pt-30 lg:pb-10">
          {FEATURES.map(({ name, glow }, index) => (
            <section
              key={name}
              className="grid items-center gap-9 lg:grid-cols-2 lg:gap-16"
              aria-labelledby={`feature-${name}`}
            >
              <div
                className={`landing-reveal flex flex-col gap-4 ${index % 2 ? 'lg:order-2' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="font-display text-[48px] text-transparent leading-none [-webkit-text-stroke:1.5px_var(--color-accent)] lg:text-[64px]"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h2
                  id={`feature-${name}`}
                  className="font-display font-medium text-[31px] leading-[1.1] tracking-[-0.02em] lg:text-[44px]"
                >
                  {t(`landing.features.${name}.title`)}
                </h2>
                <p className="max-w-lg text-[#c9c4ba] text-[16px] leading-relaxed lg:text-[18px]">
                  {t(`landing.features.${name}.text`)}
                </p>
              </div>
              <Phone
                src={shot(name)}
                alt={t(`landing.shots.${name}`)}
                glow={glow}
                delay={`${-index * 1.7}s`}
              />
            </section>
          ))}
        </div>

        <section className="mx-auto mt-18 max-w-6xl px-5 lg:mt-24 lg:px-10">
          <div className="landing-reveal relative flex flex-col items-center gap-6 overflow-hidden rounded-[28px] border border-line bg-surface px-5 py-12 text-center lg:rounded-[32px] lg:py-18">
            <div
              aria-hidden="true"
              className="absolute top-6 left-0 flex w-max gap-3.5 opacity-30 [animation:landing-ticker_60s_linear_infinite]"
            >
              {[...SHELF, ...SHELF.map(cover => ({ ...cover, id: `${cover.id}-again` }))].map(
                cover => (
                  <img
                    key={cover.id}
                    src={coverUrl(language, cover.number)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-[92px] shrink-0 self-start rounded-[4px_7px_7px_4px]"
                  />
                ),
              )}
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,28,34,0.35)_0%,var(--color-surface)_42%)]"
            />
            <h2 className="relative mt-28 max-w-2xl font-display font-medium text-[32px] leading-[1.08] tracking-[-0.02em] lg:text-[50px]">
              {t('landing.cta.title')}
            </h2>
            <p className="relative max-w-xl text-[#c9c4ba] text-[16px] leading-relaxed lg:text-[18px]">
              {t('landing.cta.text')}
            </p>
            <div className="relative w-full max-w-md">
              <Actions />
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto mt-14 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-line border-t px-5 py-6 text-muted text-sm lg:mt-20 lg:px-10">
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

function Actions() {
  const { t } = useTranslation();

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <StartDemoButton className={MAIN_BUTTON} />
      <Link to="/sign-up" className={`${OTHER_BUTTON} bg-surface/70`}>
        {t('welcome.signUp')}
      </Link>
      <p className="text-[13px] text-muted">{t('landing.demoHint')}</p>
    </div>
  );
}

function HeroPhone({ src, alt }: { src: string; alt: string }) {
  const { t } = useTranslation();

  return (
    <div className="flex justify-center lg:flex-[0.85]">
      <div className="relative w-[230px] [animation:landing-float_7s_ease-in-out_infinite] lg:w-[300px]">
        <div className="absolute -inset-10 rounded-[60px] bg-[radial-gradient(closest-side,rgba(255,90,54,0.32),rgba(255,90,54,0))]" />
        <div className="relative overflow-hidden rounded-[32px] border-[6px] border-raised bg-surface shadow-[0_40px_80px_rgba(0,0,0,0.6)] lg:rounded-[40px] lg:border-[7px]">
          <img
            src={src}
            alt={alt}
            width={390}
            height={780}
            className="block aspect-[1/2] w-full object-cover object-top"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-[8%] h-0.5 bg-accent shadow-[0_0_14px_3px_rgba(255,90,54,0.6)] [animation:landing-scan_3.2s_ease-in-out_infinite]"
          />
        </div>
        <Toast
          className="top-16 -left-[62px] [animation:landing-slide_0.7s_1.3s_cubic-bezier(.2,.8,.2,1)_both] lg:top-28 lg:-left-24"
          icon="check"
          tone="bg-owned/16 text-owned"
          title={t('landing.toasts.owned.title')}
          detail={t('landing.toasts.owned.detail')}
        />
        <Toast
          className="-right-[58px] bottom-21 [animation:landing-slide_0.7s_1.7s_cubic-bezier(.2,.8,.2,1)_both] lg:-right-18 lg:bottom-30"
          icon="books"
          tone="bg-other/16 text-other"
          title={t('landing.toasts.otherEdition.title')}
          detail={t('landing.toasts.otherEdition.detail')}
        />
      </div>
    </div>
  );
}

function Toast({
  className,
  icon,
  tone,
  title,
  detail,
}: {
  className: string;
  icon: IconName;
  tone: string;
  title: string;
  detail: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`absolute flex items-center gap-3 rounded-[18px] border border-line bg-surface/92 py-3 pr-4 pl-3 shadow-[0_20px_40px_rgba(0,0,0,0.5)] ${className}`}
    >
      <span className={`flex size-9 items-center justify-center rounded-[12px] ${tone}`}>
        <Icon name={icon} className="size-5" />
      </span>
      <span className="flex flex-col gap-0.5 text-left">
        <span className="font-bold text-[14px]">{title}</span>
        <span className="whitespace-nowrap text-[12px] text-muted">{detail}</span>
      </span>
    </div>
  );
}

function Phone({
  src,
  alt,
  glow,
  delay,
}: {
  src: string;
  alt: string;
  glow: string;
  delay: string;
}) {
  return (
    <div className="landing-phone-in flex justify-center">
      <div
        className="relative w-[230px] [animation:landing-bob_6s_ease-in-out_var(--phone-delay)_infinite] lg:w-[290px]"
        style={{ '--phone-delay': delay } as CSSProperties}
      >
        <div
          className="absolute -inset-7 rounded-[56px] [animation:landing-glow_6s_ease-in-out_var(--phone-delay)_infinite]"
          style={{ background: `radial-gradient(closest-side, ${glow}, rgba(0,0,0,0))` }}
        />
        <img
          src={src}
          alt={alt}
          loading="lazy"
          width={390}
          height={780}
          className="relative block aspect-[1/2] w-full rounded-[30px] border-[6px] border-raised bg-surface object-cover object-top shadow-[0_36px_70px_rgba(0,0,0,0.55)] lg:rounded-[36px] lg:border-[7px]"
        />
      </div>
    </div>
  );
}
