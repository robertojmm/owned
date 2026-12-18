import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { MAIN_BUTTON } from '../../components/button-styles';
import { useIsOnline } from '../../pwa/use-is-online';
import { editBook, forgetBooks } from '../api';
import type { Book, EditionOption, NewBook } from '../types';
import { ManualBookForm } from './manual-book-form';

interface EditBookFormProps {
  userId: string;
  book: Book;
  edition?: EditionOption;
  after: ReactNode;
}

export function EditBookForm({ userId, book, edition, after }: EditBookFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isOnline = useIsOnline();
  const save = useMutation({
    mutationFn: (changed: NewBook) => editBook(book.id, changed),
    onSuccess: async (_, { edition }) => {
      await navigate(edition ? `/books/${edition.isbn}` : `/books/by-id/${book.id}`, {
        replace: true,
      });
      forgetBooks(queryClient);
      await queryClient.invalidateQueries({ queryKey: ['collection', userId] });
    },
  });

  return (
    <ManualBookForm
      heading={t('manualBook.editTitle')}
      initial={{
        title: book.title,
        authors: book.authors.join(', '),
        isbn: edition?.isbn,
        publisher: edition?.publisher,
        publishedYear: edition?.publishedYear?.toString(),
      }}
      error={save.error}
      onSubmit={changed => save.mutate(changed)}
      after={after}
    >
      <button
        type="submit"
        disabled={save.isPending || !isOnline}
        className={`flex-1 ${MAIN_BUTTON}`}
      >
        {t('manualBook.save')}
      </button>
    </ManualBookForm>
  );
}
