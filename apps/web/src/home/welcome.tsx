import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { BookCover } from '../books/components/book-cover';
import { MAIN_BUTTON, OTHER_BUTTON } from '../components/button-styles';
import { Icon, type IconName } from '../components/icon';
import { Logo } from '../components/logo';
import { PageLayout } from '../components/page-layout';
import { StartDemoButton } from '../demo/components/start-demo-button';

const BENEFITS: { icon: IconName; text: 'scan' | 'devices' | 'offline' }[] = [
  { icon: 'scan', text: 'scan' },
  { icon: 'books', text: 'devices' },
  { icon: 'offline', text: 'offline' },
];

export function Welcome() {
  const { t } = useTranslation();

  return (
    <PageLayout hasNavigation={false}>
      <title>Owned?</title>
      <Logo className="mt-3 text-[26px]" />
      <div aria-hidden="true" className="relative mx-auto mt-8 h-[190px] w-[310px]">
        <BookCover
          title="Fundación"
          author="Isaac Asimov"
          className="absolute top-6 left-2 w-[108px] -rotate-[8deg]"
        />
        <BookCover
          title="It"
          author="Stephen King"
          className="absolute top-8 -right-1 w-[108px] rotate-[8deg]"
        />
        <BookCover
          title="Dune"
          author="Frank Herbert"
          className="absolute top-0 left-1/2 w-[112px] -translate-x-1/2"
        />
        <span className="absolute -top-3 left-[186px] flex size-11 items-center justify-center rounded-full bg-owned text-surface-deep">
          <Icon name="check" className="size-6" strokeWidth={2.4} />
        </span>
      </div>
      <h1 className="mt-10 font-display font-medium text-[38px] leading-[1.1] tracking-[-0.02em]">
        {t('welcome.headline')}
      </h1>
      <ul className="mt-6 flex flex-col gap-3.5">
        {BENEFITS.map(({ icon, text }) => (
          <li key={text} className="flex gap-3 text-[15px] leading-snug">
            <Icon name={icon} className="mt-px size-5 shrink-0 text-accent" />
            {t(`welcome.${text}`)}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Link to="/sign-up" className={MAIN_BUTTON}>
          {t('welcome.signUp')}
        </Link>
        <Link to="/sign-in" className={OTHER_BUTTON}>
          {t('welcome.signIn')}
        </Link>
        <StartDemoButton className="flex min-h-11 cursor-pointer items-center justify-center font-semibold text-[15px] text-accent underline underline-offset-4 disabled:opacity-60" />
        <Link
          to="/about"
          className="flex min-h-11 items-center justify-center text-muted text-sm underline underline-offset-4 hover:text-ink"
        >
          {t('more.about')}
        </Link>
      </div>
    </PageLayout>
  );
}
