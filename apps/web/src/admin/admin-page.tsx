import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';

import { isAdmin, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { PageLayout } from '../components/page-layout';
import { Segmented } from '../components/segmented';
import { CatalogPanel } from './components/catalog-panel';
import { OverviewPanel } from './components/overview-panel';
import { ReadersPanel } from './components/readers-panel';
import { ReportsPanel } from './components/reports-panel';
import { ReviewsPanel } from './components/reviews-panel';

const TABS = ['overview', 'reports', 'readers', 'reviews', 'catalog'] as const;

type Tab = (typeof TABS)[number];

function tabOf(value: string | null): Tab {
  return TABS.find(tab => tab === value) ?? 'overview';
}

export default function AdminPage() {
  const { t } = useTranslation();
  const session = useSession();
  const [params, setParams] = useSearchParams();
  const tab = tabOf(params.get('tab'));

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', '/admin')} replace />;
  }
  if (session.data && !isAdmin(session.data.user)) {
    return <Navigate to="/" replace />;
  }

  return (
    <PageLayout hasDesktopBar>
      <title>{`${t('admin.title')} · Owned?`}</title>
      <h1 className="font-display font-semibold text-[34px] leading-tight lg:text-[40px]">
        {t('admin.title')}
      </h1>
      <p className="mt-1 text-muted text-sm leading-relaxed">{t('admin.privacy')}</p>
      <div className="-mx-5 mt-5 mb-5 overflow-x-auto px-5 lg:mx-0 lg:overflow-visible lg:px-0">
        <Segmented
          label={t('admin.sections')}
          isStretchedOnDesktop
          value={tab}
          options={TABS.map(value => ({ value, label: t(`admin.tabs.${value}`) }))}
          onChange={value =>
            setParams(value === 'overview' ? {} : { tab: value }, { replace: true })
          }
        />
      </div>
      {session.data &&
        (tab === 'overview' ? (
          <OverviewPanel />
        ) : tab === 'reports' ? (
          <ReportsPanel />
        ) : tab === 'readers' ? (
          <ReadersPanel />
        ) : tab === 'catalog' ? (
          <CatalogPanel />
        ) : (
          <ReviewsPanel />
        ))}
    </PageLayout>
  );
}
