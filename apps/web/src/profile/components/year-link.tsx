import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';
import { shownYear, yearPath } from '../year-path';

export function YearLink({ username, isOwn }: { username: string; isOwn: boolean }) {
  const { t } = useTranslation();
  const year = shownYear(new Date());

  return (
    <Link
      to={yearPath(username, year)}
      className="flex items-center justify-between gap-3 rounded-[20px] border border-accent/40 bg-accent/8 p-4 hover:bg-accent/12"
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-display font-semibold text-[20px]">
          {t(isOwn ? 'year.linkOwn' : 'year.linkTheirs', { year })}
        </span>
        <span className="text-[13px] text-muted">{t('year.linkHint')}</span>
      </span>
      <Icon name="chevron" className="size-[18px] shrink-0 text-accent" />
    </Link>
  );
}
