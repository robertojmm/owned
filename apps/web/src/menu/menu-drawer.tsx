import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Logo } from '../components/logo';
import { MenuContent } from './menu-content';
import { MenuIcon } from './menu-icon';

const ROUND_BUTTON = 'cursor-pointer rounded-full p-2.5 hover:bg-ink/10';
const WIDE_SCREEN = '(min-width: 64rem)';

export function MenuDrawer() {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  useEffect(() => {
    const wideScreen = window.matchMedia(WIDE_SCREEN);
    const closeDrawer = () => dialog.current?.close();

    wideScreen.addEventListener('change', closeDrawer);

    return () => wideScreen.removeEventListener('change', closeDrawer);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label={t('menu.open')}
        aria-haspopup="dialog"
        className={`-ml-2.5 ${ROUND_BUTTON}`}
        onClick={() => dialog.current?.showModal()}
      >
        <MenuIcon name="menu" />
      </button>
      <dialog
        ref={dialog}
        aria-label={t('menu.title')}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-surface text-ink shadow-2xl transition-transform duration-200 backdrop:bg-black/60 motion-reduce:transition-none starting:open:-translate-x-full"
        onClick={event => {
          if (event.target === event.currentTarget) {
            close();
          }
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            close();
          }
        }}
      >
        <div className="flex min-h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between pl-4">
            <Logo className="text-2xl" />
            <button
              type="button"
              aria-label={t('menu.close')}
              className={ROUND_BUTTON}
              onClick={close}
            >
              <MenuIcon name="close" />
            </button>
          </div>
          <MenuContent onSelect={close} />
        </div>
      </dialog>
    </>
  );
}
