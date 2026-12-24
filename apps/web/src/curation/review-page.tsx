import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';

import { CatalogPanel } from '../admin/components/catalog-panel';
import { canCurate, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { PageLayout } from '../components/page-layout';
import { Segmented } from '../components/segmented';
import { SuggestionsPanel } from './components/suggestions-panel';

const TABS = ['suggestions', 'catalog'] as const;

type Tab = (typeof TABS)[number];

export default function ReviewPage() {
  const { t } = useTranslation();
  const session = useSession();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'catalog' ? 'catalog' : 'suggestions';

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', '/review')} replace />;
  }
  if (session.data && !canCurate(session.data.user)) {
    return <Navigate to="/" replace />;
  }

  return (
    <PageLayout hasDesktopBar>
      <title>{`${t('curation.title')} · Owned?`}</title>
      <h1 className="font-display font-semibold text-[34px] leading-tight lg:text-[40px]">
        {t('curation.title')}
      </h1>
      <div className="mt-5 mb-5">
        <Segmented
          label={t('curation.sections')}
          isStretchedOnDesktop
          value={tab}
          options={TABS.map(value => ({ value, label: t(`curation.tabs.${value}`) }))}
          onChange={value =>
            setParams(value === 'catalog' ? { tab: value } : {}, { replace: true })
          }
        />
      </div>
      {session.data && (tab === 'catalog' ? <CatalogPanel /> : <SuggestionsPanel />)}
    </PageLayout>
  );
}
