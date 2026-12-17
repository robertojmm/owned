import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';

import { useChangeCollection } from '../../collection/api';
import { MAIN_BUTTON, OTHER_BUTTON } from '../../components/button-styles';
import { addBook, forgetBooks } from '../api';
import type { NewBook } from '../types';
import { ManualBookForm } from './manual-book-form';

type Intent = 'own' | 'want';

export function NewBookForm({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const change = useChangeCollection(userId);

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
      initial={{
        title: searchParams.get('title') ?? '',
        isbn: searchParams.get('isbn') ?? '',
      }}
      error={save.error}
      onSubmit={(book, button) => save.mutate({ book, intent: button === 'want' ? 'want' : 'own' })}
    >
      <button type="submit" value="own" disabled={save.isPending} className={MAIN_BUTTON}>
        {t('collection.own')}
      </button>
      <button type="submit" value="want" disabled={save.isPending} className={OTHER_BUTTON}>
        {t('collection.want')}
      </button>
    </ManualBookForm>
  );
}
