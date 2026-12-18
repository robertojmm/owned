import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const SHOWN_FOR_MS = 2_500;

interface NotImplementedProps {
  className: string;
  label?: string;
  isBlock?: boolean;
  children: ReactNode;
}

export function NotImplemented({
  className,
  label,
  isBlock = false,
  children,
}: NotImplementedProps) {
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
    <span className={`relative ${isBlock ? 'flex' : 'inline-flex'}`}>
      <button
        type="button"
        aria-label={label}
        aria-disabled="true"
        className={className}
        onClick={() => setIsShown(true)}
      >
        {children}
      </button>
      {isShown && (
        <span
          role="status"
          className="absolute top-full right-0 z-30 -mt-1 whitespace-nowrap rounded-xl border border-line bg-raised px-3 py-2 font-medium text-ink text-sm shadow-xl"
        >
          {t('common.notImplemented')}
        </span>
      )}
    </span>
  );
}
