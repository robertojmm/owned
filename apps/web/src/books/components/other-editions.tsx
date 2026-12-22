import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { EditionPicker } from './edition-picker';

interface OtherEditionsProps {
  userId: string;
  bookId: string;
  currentIsbn: string;
}

export function OtherEditions(props: OtherEditionsProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  if (isOpen) {
    return <EditionPicker {...props} />;
  }

  return (
    <button
      type="button"
      className={`self-start ${SMALL_OTHER_BUTTON}`}
      onClick={() => setIsOpen(true)}
    >
      <Icon name="books" className="size-4" />
      {t('books.information.otherEditions')}
    </button>
  );
}
