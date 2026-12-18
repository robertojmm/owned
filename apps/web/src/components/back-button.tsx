import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Icon } from './icon';

interface BackButtonProps {
  fallback?: string;
  isOverImage?: boolean;
}

export function BackButton({ fallback = '/', isOverImage = false }: BackButtonProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canGoBack = (window.history.state as { idx?: number } | null)?.idx;

  return (
    <button
      type="button"
      aria-label={t('common.back')}
      className={`-ml-1 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink ${
        isOverImage ? 'bg-black/35 hover:bg-black/50' : 'hover:bg-ink/10'
      }`}
      onClick={() => (canGoBack ? navigate(-1) : navigate(fallback))}
    >
      <Icon name="back" className="size-[22px]" />
    </button>
  );
}
