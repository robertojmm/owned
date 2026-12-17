import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { MAIN_BUTTON } from '../../components/button-styles';
import { editBook, forgetBooks } from '../api';
import type { Book, EditionOption, NewBook } from '../types';
import { ManualBookForm } from './manual-book-form';

interface EditBookFormProps {
  userId: string;
  book: Book;
  edition?: EditionOption;
}

export function EditBookForm({ userId, book, edition }: EditBookFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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
      initial={{
        title: book.title,
        authors: book.authors.join(', '),
        isbn: edition?.isbn,
        publisher: edition?.publisher,
        publishedYear: edition?.publishedYear?.toString(),
      }}
      error={save.error}
      onSubmit={changed => save.mutate(changed)}
    >
      <button type="submit" disabled={save.isPending} className={MAIN_BUTTON}>
        {t('manualBook.save')}
      </button>
    </ManualBookForm>
  );
}
