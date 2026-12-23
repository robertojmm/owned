import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';
import { Notice } from '../../components/notice';
import { playSound } from '../../sounds/play-sound';
import { useScanner } from '../use-scanner';

const WARNING_TIME_IN_MS = 2_500;

interface CameraProps {
  hint: string;
  isHintDone?: boolean;
  className: string;
  frameClassName: string;
  hintClassName: string;
  onIsbn: (isbn: string) => void;
  onWriteInstead?: () => void;
}

export function Camera({
  hint,
  isHintDone = false,
  className,
  frameClassName,
  hintClassName,
  onIsbn,
  onWriteInstead,
}: CameraProps) {
  const { t } = useTranslation();
  const video = useRef<HTMLVideoElement>(null);
  const [otherBarcodeAt, setOtherBarcodeAt] = useState<number | null>(null);
  const unreadSoundAt = useRef(0);

  const { status, retry } = useScanner(video, reading => {
    if (reading.type === 'isbn') {
      onIsbn(reading.isbn);
    } else if (reading.type === 'other') {
      const now = Date.now();

      if (now - unreadSoundAt.current > WARNING_TIME_IN_MS) {
        unreadSoundAt.current = now;
        playSound('unread');
      }
      setOtherBarcodeAt(now);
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
  const isOtherBarcode = otherBarcodeAt !== null;

  return (
    <div
      className={`overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#2a2824,#0c0c0e_70%)] ${className}`}
    >
      <video
        ref={video}
        muted
        playsInline
        className={`absolute inset-0 size-full object-cover ${isWorking ? '' : 'hidden'}`}
      />
      {isWorking ? (
        <>
          <div
            aria-hidden="true"
            className={`absolute rounded-[18px] border-[2.5px] border-accent ${frameClassName}`}
          />
          <p
            role="status"
            className={`absolute inset-x-6 flex items-center justify-center gap-1.5 text-center font-medium text-[15px] text-ink [text-shadow:0_1px_6px_rgba(0,0,0,0.8)] ${hintClassName}`}
          >
            {isHintDone && !isOtherBarcode && status === 'scanning' && (
              <Icon name="check" className="size-4 text-owned" strokeWidth={2.4} />
            )}
            {status === 'starting'
              ? t('scanner.starting')
              : isOtherBarcode
                ? t('scanner.otherBarcode')
                : hint}
          </p>
        </>
      ) : (
        <div className="absolute inset-x-5 top-24 flex flex-col gap-4">
          <Notice
            title={t(`scanner.problems.${status}.title`)}
            hint={t(`scanner.problems.${status}.hint`)}
            onRetry={retry}
          />
          {onWriteInstead ? (
            <button
              type="button"
              className="cursor-pointer self-center font-medium text-accent text-sm"
              onClick={onWriteInstead}
            >
              {t('scanner.writeIsbn')}
            </button>
          ) : (
            <Link to="/" className="self-center font-medium text-accent text-sm">
              {t('scanner.writeInstead')}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
