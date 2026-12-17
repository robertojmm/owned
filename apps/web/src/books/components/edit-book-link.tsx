import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { Book } from '../types';

export function EditBookLink({ book }: { book: Book }) {
  const { t } = useTranslation();

  if (!book.isEditable) {
    return null;
  }

  return (
    <Link
      to={`/books/by-id/${book.id}/edit`}
      className="mt-6 inline-block self-start text-accent underline underline-offset-4"
    >
      {t('manualBook.edit')}
    </Link>
  );
}
