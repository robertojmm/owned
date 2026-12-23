import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { type PushState, pushKey, pushState, turnPushOff, turnPushOn } from '../push';
import { PushStepError } from '../push-step';

export function PushSection({ isOnline }: { isOnline: boolean }) {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<PushState>();
  const [publicKey, setPublicKey] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState<PushStepError>();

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
        <button
          type="button"
          disabled={isBusy || !isOnline}
          onClick={() => change(false)}
          className={`self-start ${SMALL_OTHER_BUTTON} px-5`}
        >
          {t('notifications.push.turnOff')}
        </button>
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
