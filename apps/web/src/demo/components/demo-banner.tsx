import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { isDemo, signOut, useSession } from '../../auth/auth-client';
import { hoursLeft } from '../demo-time';

export function DemoBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useSession();
  const [isLeaving, setIsLeaving] = useState(false);
  const user = data?.user;

  if (!user || !isDemo(user)) {
    return null;
  }

  async function signUp() {
    if (!user) {
      return;
    }

    setIsLeaving(true);

    if (await signOut(user.id)) {
      navigate('/sign-up', { replace: true });
    } else {
      setIsLeaving(false);
    }
  }

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] border border-accent/40 bg-accent/8 px-4 py-3 text-sm leading-snug"
    >
      <span className="flex-1">
        {t('demo.banner', { count: hoursLeft(user.createdAt, new Date()) })}
      </span>
      <button
        type="button"
        onClick={signUp}
        disabled={isLeaving}
        className="shrink-0 cursor-pointer font-semibold text-accent underline underline-offset-4 disabled:opacity-60"
      >
        {t('demo.signUp')}
      </button>
    </div>
  );
}
