import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { type DemoProblem, demoProblemOf, startDemo } from '../api';

export function StartDemoButton({ className }: { className: string }) {
  const { t } = useTranslation();
  const [isStarting, setIsStarting] = useState(false);
  const [problem, setProblem] = useState<DemoProblem>();

  async function start() {
    setIsStarting(true);
    setProblem(undefined);

    try {
      await startDemo();
      window.location.assign('/');
    } catch (error) {
      setProblem(demoProblemOf(error));
      setIsStarting(false);
    }
  }

  return (
    <>
      <button type="button" onClick={start} disabled={isStarting} className={className}>
        {isStarting ? t('demo.starting') : t('demo.start')}
      </button>
      {problem && (
        <p
          role="alert"
          className="rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm leading-snug"
        >
          {t(`demo.problems.${problem}`)}
        </p>
      )}
    </>
  );
}
