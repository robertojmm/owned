import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';
import type { Book } from '../types';

export function EditBookLink({ book }: { book: Book }) {
  const { t } = useTranslation();

  if (!book.isEditable) {
    return null;
  }

  return (
    <Link
      to={`/books/by-id/${book.id}/edit`}
      className="inline-flex items-center gap-2 self-start font-medium text-accent text-sm"
    >
      <Icon name="pen" className="size-4" />
      {t('manualBook.edit')}
    </Link>
  );
}
