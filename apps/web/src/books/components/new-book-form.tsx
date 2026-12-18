import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';

import { useChangeCollection } from '../../collection/api';
import { MAIN_BUTTON, OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { useIsOnline } from '../../pwa/use-is-online';
import { addBook, forgetBooks } from '../api';
import type { NewBook } from '../types';
import { ManualBookForm } from './manual-book-form';

type Intent = 'own' | 'want';

export function NewBookForm({ userId, subtitle }: { userId: string; subtitle: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const change = useChangeCollection(userId);

  const isOnline = useIsOnline();
  const save = useMutation({
    mutationFn: async ({ book, intent }: { book: NewBook; intent: Intent }) => {
      const { id } = await addBook(book);
      const isbn = book.edition?.isbn;

      forgetBooks(queryClient);
      await change.mutateAsync({ type: intent, bookId: id, isbn }).catch(() => undefined);

      return isbn ? `/books/${isbn}` : `/books/by-id/${id}`;
    },
    onSuccess: path => navigate(path, { replace: true }),
  });

  return (
    <ManualBookForm
      heading={t('manualBook.title')}
      subtitle={subtitle}
      initial={{
        title: searchParams.get('title') ?? '',
        isbn: searchParams.get('isbn') ?? '',
      }}
      error={save.error}
      onSubmit={(book, button) => save.mutate({ book, intent: button === 'want' ? 'want' : 'own' })}
    >
      <button
        type="submit"
        value="want"
        aria-label={t('collection.want')}
        disabled={save.isPending || !isOnline}
        className={`w-13 px-0 sm:w-auto sm:px-5 ${OTHER_BUTTON}`}
      >
        <Icon name="heart" className="size-5 text-wanted" />
        <span className="hidden sm:inline">{t('collection.want')}</span>
      </button>
      <button
        type="submit"
        value="own"
        disabled={save.isPending || !isOnline}
        className={`flex-1 ${MAIN_BUTTON}`}
      >
        {t('manualBook.saveOwned')}
      </button>
    </ManualBookForm>
  );
}
