import { useTranslation } from 'react-i18next';

import { isDemo, useSession } from '../../auth/auth-client';
import { GithubMark, REPOSITORY_URL } from '../../components/github-mark';
import { Icon } from '../../components/icon';

export function DemoSourceCard() {
  const { t } = useTranslation();
  const { data } = useSession();

  if (!data?.user || !isDemo(data.user)) {
    return null;
  }

  return (
    <a
      href={REPOSITORY_URL}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 hover:bg-raised"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-raised">
        <GithubMark />
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="font-semibold text-[15px]">{t('demo.source.title')}</span>
        <span className="text-[13px] text-muted">{t('demo.source.text')}</span>
      </span>
      <Icon name="chevron" className="size-4 text-muted" />
    </a>
  );
}
