import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { useScanner } from './use-scanner';

const WARNING_TIME_IN_MS = 2_500;
const VIBRATION_IN_MS = 50;

export default function ScanPage() {
  const { t } = useTranslation();
  const session = useSession();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', '/scan')} replace />;
  }

  return (
    <PageLayout>
      <title>{`${t('scanner.title')} · Owned?`}</title>
      <h1 className="mb-4 font-display text-3xl">{t('scanner.title')}</h1>
      {session.data && <Scanner />}
      <Link to="/" className="mt-8 inline-block text-accent underline underline-offset-4">
        {t('scanner.writeInstead')}
      </Link>
    </PageLayout>
  );
}

function Scanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const [otherBarcodeAt, setOtherBarcodeAt] = useState<number | null>(null);

  const { status, retry } = useScanner(video, reading => {
    if (reading.type === 'isbn') {
      navigator.vibrate?.(VIBRATION_IN_MS);
      navigate(`/books/${reading.isbn}`, { replace: true });
    } else if (reading.type === 'other') {
      setOtherBarcodeAt(Date.now());
    }
  });

  useEffect(() => {
    if (otherBarcodeAt === null) {
      return;
    }

    const timeout = setTimeout(() => setOtherBarcodeAt(null), WARNING_TIME_IN_MS);

    return () => clearTimeout(timeout);
  }, [otherBarcodeAt]);

  const isWorking = status === 'starting' || status === 'scanning';

  return (
    <>
      <div
        className={`relative aspect-square max-h-[60dvh] w-full overflow-hidden rounded-3xl bg-black sm:aspect-video ${isWorking ? '' : 'hidden'}`}
      >
        <video ref={video} muted playsInline className="size-full object-cover" />
        <div
          aria-hidden="true"
          className="absolute inset-x-8 inset-y-1/4 rounded-2xl border-2 border-accent/80"
        />
      </div>

      {isWorking ? (
        <p role="status" className="mt-4 text-center text-ink/80">
          {t(
            status === 'starting'
              ? 'scanner.starting'
              : otherBarcodeAt === null
                ? 'scanner.hint'
                : 'scanner.otherBarcode',
          )}
        </p>
      ) : (
        <Notice
          title={t(`scanner.problems.${status}.title`)}
          hint={t(`scanner.problems.${status}.hint`)}
          onRetry={retry}
        />
      )}
    </>
  );
}
