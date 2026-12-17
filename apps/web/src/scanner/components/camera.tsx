import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Notice } from '../../components/notice';
import { useScanner } from '../use-scanner';

const WARNING_TIME_IN_MS = 2_500;

interface CameraProps {
  hint: string;
  onIsbn: (isbn: string) => void;
}

export function Camera({ hint, onIsbn }: CameraProps) {
  const { t } = useTranslation();
  const video = useRef<HTMLVideoElement>(null);
  const [otherBarcodeAt, setOtherBarcodeAt] = useState<number | null>(null);

  const { status, retry } = useScanner(video, reading => {
    if (reading.type === 'isbn') {
      onIsbn(reading.isbn);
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
          {status === 'starting'
            ? t('scanner.starting')
            : otherBarcodeAt === null
              ? hint
              : t('scanner.otherBarcode')}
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
