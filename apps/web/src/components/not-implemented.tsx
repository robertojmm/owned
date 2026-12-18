import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

const SHOWN_FOR_MS = 2_500;

interface NotImplementedProps {
  className: string;
  label?: string;
  children: ReactNode;
}

export function NotImplemented({ className, label, children }: NotImplementedProps) {
  const { t } = useTranslation();
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (!isShown) {
      return;
    }

    const timeout = setTimeout(() => setIsShown(false), SHOWN_FOR_MS);

    return () => clearTimeout(timeout);
  }, [isShown]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-disabled="true"
        className={className}
        onClick={() => setIsShown(true)}
      >
        {children}
      </button>
      {isShown &&
        createPortal(
          <p
            role="status"
            className="fixed bottom-32 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-raised px-5 py-3 font-medium text-ink text-sm shadow-xl lg:bottom-10"
          >
            {t('common.notImplemented')}
          </p>,
          document.body,
        )}
    </>
  );
}
