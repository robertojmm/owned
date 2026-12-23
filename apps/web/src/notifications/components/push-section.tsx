import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import {
  isInstalledInSamsungInternet,
  type PushState,
  pushKey,
  pushState,
  showTestNotice,
  turnPushOff,
  turnPushOn,
} from '../push';
import { PushStepError } from '../push-step';

export function PushSection({ isOnline }: { isOnline: boolean }) {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<PushState>();
  const [publicKey, setPublicKey] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState<PushStepError>();
  const [hasTested, setHasTested] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    Promise.all([pushState(), pushKey().catch(() => undefined)]).then(([found, key]) => {
      if (isCurrent) {
        setState(found);
        setPublicKey(key);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  if (!state || state === 'unsupported' || (!publicKey && state !== 'needsInstall')) {
    return null;
  }

  const change = async (turnOn: boolean) => {
    setIsBusy(true);
    setFailure(undefined);

    try {
      setState(
        turnOn && publicKey
          ? await turnPushOn(publicKey, i18n.resolvedLanguage === 'en' ? 'en' : 'es')
          : await turnPushOff(),
      );
    } catch (error) {
      console.error(error);
      setFailure(error instanceof PushStepError ? error : new PushStepError('server', 'unknown'));
    } finally {
      setIsBusy(false);
    }
  };

  const test = async () => {
    setFailure(undefined);

    try {
      await showTestNotice(t('notifications.push.test.title'), t('notifications.push.test.body'));
      setHasTested(true);
    } catch (error) {
      console.error(error);
      setFailure(
        error instanceof PushStepError ? error : new PushStepError('subscribe', 'unknown'),
      );
    }
  };

  return (
    <section
      aria-label={t('notifications.push.title')}
      className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <h2 className="flex items-center gap-2.5 font-semibold text-[17px]">
        <Icon name="bell" />
        {t('notifications.push.title')}
      </h2>
      <p className="text-[15px] text-muted leading-relaxed">
        {t(`notifications.push.hints.${state}`)}
      </p>
      {state === 'off' && (
        <button
          type="button"
          disabled={isBusy || !isOnline}
          onClick={() => change(true)}
          className={`self-start ${SMALL_MAIN_BUTTON} px-5`}
        >
          {t('notifications.push.turnOn')}
        </button>
      )}
      {state === 'on' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={test}
            className={`${SMALL_OTHER_BUTTON} px-5`}
          >
            {t('notifications.push.test.button')}
          </button>
          <button
            type="button"
            disabled={isBusy || !isOnline}
            onClick={() => change(false)}
            className={`${SMALL_OTHER_BUTTON} px-5`}
          >
            {t('notifications.push.turnOff')}
          </button>
        </div>
      )}
      {(state === 'off' || state === 'on') && isInstalledInSamsungInternet() && (
        <p className="text-muted text-sm leading-relaxed">{t('notifications.push.samsung')}</p>
      )}
      {state === 'on' && hasTested && (
        <p role="status" className="text-muted text-sm leading-relaxed">
          {t('notifications.push.test.hint')}
        </p>
      )}
      {failure && (
        <p role="alert" className="text-accent text-sm leading-relaxed">
          {t(`notifications.push.failures.${failure.step}`)}{' '}
          <span className="text-muted">({failure.reason})</span>
        </p>
      )}
    </section>
  );
}
