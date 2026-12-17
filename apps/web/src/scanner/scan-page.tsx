import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { AddManyBooks } from '../collection/components/add-many-books';
import { PageLayout } from '../components/page-layout';
import { Camera } from './components/camera';

const VIBRATION_IN_MS = 50;
const MODES = ['one', 'many'] as const;

type Mode = (typeof MODES)[number];

export default function ScanPage() {
  const { t } = useTranslation();
  const session = useSession();
  const { pathname, search } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: Mode = searchParams.get('mode') === 'many' ? 'many' : 'one';

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `${pathname}${search}`)} replace />;
  }

  return (
    <PageLayout>
      <title>{`${t('scanner.title')} · Owned?`}</title>
      <h1 className="mb-4 font-display text-3xl">{t('scanner.title')}</h1>
      <fieldset aria-label={t('scanner.mode.label')} className="mb-5 flex gap-1">
        {MODES.map(option => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            className={`cursor-pointer rounded-full px-4 py-1.5 ${
              mode === option ? 'bg-ink/15 font-semibold text-ink' : 'text-ink/60 hover:text-ink'
            }`}
            onClick={() =>
              setSearchParams(option === 'many' ? { mode: 'many' } : {}, { replace: true })
            }
          >
            {t(`scanner.mode.${option}`)}
          </button>
        ))}
      </fieldset>
      {session.data &&
        (mode === 'many' ? <AddManyBooks userId={session.data.user.id} /> : <ScanOne />)}
      {mode === 'one' && (
        <Link to="/" className="mt-8 inline-block text-accent underline underline-offset-4">
          {t('scanner.writeInstead')}
        </Link>
      )}
    </PageLayout>
  );
}

function ScanOne() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <Camera
      hint={t('scanner.hint')}
      onIsbn={isbn => {
        navigator.vibrate?.(VIBRATION_IN_MS);
        navigate(`/books/${isbn}`, { replace: true });
      }}
    />
  );
}
