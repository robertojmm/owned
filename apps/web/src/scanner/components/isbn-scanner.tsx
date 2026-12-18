import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../../components/icon';
import { Camera } from './camera';

const VIBRATION_IN_MS = 50;

interface IsbnScannerProps {
  onIsbn: (isbn: string) => void;
  onClose: () => void;
}

export function IsbnScanner({ onIsbn, onClose }: IsbnScannerProps) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;

    element?.showModal();

    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={t('manualBook.scanIsbn')}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-black text-ink"
      onCancel={onClose}
    >
      <div className="relative mx-auto h-full max-w-md overflow-hidden">
        <Camera
          hint={t('scanner.hint')}
          className="absolute inset-0"
          frameClassName="inset-x-[13%] top-[36%] h-[22%]"
          hintClassName="bottom-12"
          onIsbn={isbn => {
            navigator.vibrate?.(VIBRATION_IN_MS);
            onIsbn(isbn);
          }}
          onWriteInstead={onClose}
        />
        <button
          type="button"
          aria-label={t('common.close')}
          className="absolute top-4 left-4 flex size-11 cursor-pointer items-center justify-center rounded-full bg-black/55 text-ink"
          onClick={onClose}
        >
          <Icon name="close" className="size-[22px]" />
        </button>
      </div>
    </dialog>
  );
}
