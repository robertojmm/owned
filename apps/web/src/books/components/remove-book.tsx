import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { ApiError } from '../../api/client';
import { MAIN_BUTTON, OTHER_BUTTON } from '../../components/button-styles';
import { forgetBooks, removeBook } from '../api';

export function RemoveBook({ userId, bookId }: { userId: string; bookId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);

  const remove = useMutation({
    mutationFn: () => removeBook(bookId),
    onSuccess: async () => {
      await navigate('/owned', { replace: true });
      forgetBooks(queryClient);
      await queryClient.invalidateQueries({ queryKey: ['collection', userId] });
    },
  });
  const isInUse = remove.error instanceof ApiError && remove.error.status === 409;

  if (!isAsking) {
    return (
      <button
        type="button"
        className="mt-10 cursor-pointer self-start text-accent underline underline-offset-4"
        onClick={() => setIsAsking(true)}
      >
        {t('manualBook.remove')}
      </button>
    );
  }

  return (
    <section className="mt-10 rounded-2xl border border-accent/60 p-5">
      <h2 className="font-semibold">{t('manualBook.removeTitle')}</h2>
      <p className="mt-1 text-ink/75 text-sm">{t('manualBook.removeHint')}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={remove.isPending}
          className={MAIN_BUTTON}
          onClick={() => remove.mutate()}
        >
          {t('manualBook.confirmRemove')}
        </button>
        <button
          type="button"
          disabled={remove.isPending}
          className={OTHER_BUTTON}
          onClick={() => {
            remove.reset();
            setIsAsking(false);
          }}
        >
          {t('common.cancel')}
        </button>
      </div>
      {remove.isError && (
        <p role="alert" className="mt-4 text-accent text-sm">
          {t(isInUse ? 'manualBook.errors.inUse' : 'manualBook.errors.notRemoved')}
        </p>
      )}
    </section>
  );
}
