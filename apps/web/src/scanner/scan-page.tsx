import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { AddManyBooks } from '../collection/components/add-many-books';
import { Icon } from '../components/icon';
import { Segmented } from '../components/segmented';
import { playSound } from '../sounds/play-sound';
import { Camera } from './components/camera';
import { ScanResult } from './components/scan-result';

const VIBRATION_IN_MS = 50;
const IGNORED_AFTER_CLOSING_IN_MS = 3_000;

type Mode = 'one' | 'many';

export default function ScanPage() {
  const { t } = useTranslation();
  const session = useSession();
  const { pathname, search } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isPasting, setIsPasting] = useState(false);
  const mode: Mode = searchParams.get('mode') === 'many' ? 'many' : 'one';

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `${pathname}${search}`)} replace />;
  }

  return (
    <main className="fixed inset-0 bg-black">
      <title>{`${t('scanner.title')} · Owned?`}</title>
      <div className="relative mx-auto h-full max-w-md overflow-hidden">
        {session.data &&
          (mode === 'many' ? (
            <AddManyBooks
              userId={session.data.user.id}
              isPasting={isPasting}
              onPasted={() => setIsPasting(false)}
            />
          ) : (
            <ScanOne userId={session.data.user.id} />
          ))}
        <header className="absolute inset-x-4 top-4 flex items-center justify-between">
          <Link
            to="/"
            aria-label={t('common.close')}
            className="flex size-11 items-center justify-center rounded-full bg-black/55 text-ink"
          >
            <Icon name="close" className="size-[22px]" />
          </Link>
          <Segmented<Mode>
            label={t('scanner.mode.label')}
            value={mode}
            isOverCamera
            options={[
              { value: 'one', label: t('scanner.mode.one') },
              { value: 'many', label: t('scanner.mode.many') },
            ]}
            onChange={value =>
              setSearchParams(value === 'many' ? { mode: 'many' } : {}, { replace: true })
            }
          />
          {mode === 'many' ? (
            <button
              type="button"
              aria-label={t('addMany.pasteLabel')}
              aria-pressed={isPasting}
              className={`flex size-11 cursor-pointer items-center justify-center rounded-full ${
                isPasting ? 'bg-ink text-surface-deep' : 'bg-black/55 text-ink'
              }`}
              onClick={() => setIsPasting(!isPasting)}
            >
              <Icon name="paste" className="size-5" />
            </button>
          ) : (
            <span className="size-11" />
          )}
        </header>
      </div>
    </main>
  );
}

function ScanOne({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isbn, setIsbn] = useState<string>();
  const [announcement, setAnnouncement] = useState('');
  const closed = useRef<{ isbn: string; at: number }>(undefined);

  return (
    <>
      <Camera
        hint={t('scanner.hint')}
        className="absolute inset-0"
        frameClassName="inset-x-[13%] top-[36%] h-[22%]"
        hintClassName={isbn ? 'hidden' : 'bottom-12'}
        onIsbn={read => {
          const wasClosed =
            closed.current?.isbn === read &&
            Date.now() - closed.current.at < IGNORED_AFTER_CLOSING_IN_MS;

          if (isbn || wasClosed) {
            return;
          }
          navigator.vibrate?.(VIBRATION_IN_MS);
          playSound('read');
          setAnnouncement('');
          setIsbn(read);
        }}
      />
      {isbn && (
        <ScanResult
          userId={userId}
          isbn={isbn}
          onSee={() => navigate(`/books/${isbn}`)}
          onNext={() => {
            closed.current = { isbn, at: Date.now() };
            setIsbn(undefined);
          }}
          onAnswer={setAnnouncement}
        />
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
