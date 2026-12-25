import { useTranslation } from 'react-i18next';

import type { EditionCorrection } from '../../admin/api';
import { AuthorsField } from '../../books/components/authors-field';
import { TextField } from '../../components/text-field';
import type { BookValues } from '../api';

export interface EditionDefaults {
  title: string;
  subtitle?: string | null;
  publisher?: string | null;
  publishedYear?: number | null;
  language?: string | null;
}

interface CorrectionFieldsProps {
  book?: BookValues;
  edition?: EditionDefaults;
  bookTitle?: string;
  editionTitle?: string;
  prefix?: string;
  onAuthorsChange: (authors: string[]) => void;
}

const GROUP = 'flex flex-col gap-3';
const GROUP_TITLE = 'font-semibold text-muted text-xs uppercase tracking-wide';

export function CorrectionFields({
  book,
  edition,
  bookTitle,
  editionTitle,
  prefix = '',
  onAuthorsChange,
}: CorrectionFieldsProps) {
  const { t } = useTranslation();
  const hasBoth = Boolean(book && edition);

  return (
    <>
      {book && (
        <fieldset className={GROUP}>
          {(hasBoth || bookTitle) && (
            <legend className={`${GROUP_TITLE} mb-3`}>{bookTitle ?? t('curation.theBook')}</legend>
          )}
          <TextField
            label={t('admin.catalog.title')}
            name="book-title"
            defaultValue={book.title}
            maxLength={300}
          />
          <AuthorsField initial={book.authors} onChange={onAuthorsChange} />
        </fieldset>
      )}
      {edition && (
        <fieldset className={GROUP}>
          {(hasBoth || editionTitle) && (
            <legend className={`${GROUP_TITLE} mb-3`}>
              {editionTitle ?? t('curation.theEdition')}
            </legend>
          )}
          <TextField
            label={t('admin.catalog.title')}
            name={`${prefix}edition-title`}
            defaultValue={edition.title}
            maxLength={300}
          />
          <TextField
            label={t('admin.catalog.subtitle')}
            name={`${prefix}subtitle`}
            defaultValue={edition.subtitle ?? undefined}
            maxLength={300}
            required={false}
          />
          <TextField
            label={t('admin.catalog.publisher')}
            name={`${prefix}publisher`}
            defaultValue={edition.publisher ?? undefined}
            maxLength={200}
            required={false}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label={t('admin.catalog.year')}
              name={`${prefix}publishedYear`}
              type="number"
              inputMode="numeric"
              min={1000}
              max={2100}
              defaultValue={edition.publishedYear ?? undefined}
              required={false}
            />
            <TextField
              label={t('admin.catalog.language')}
              name={`${prefix}language`}
              defaultValue={edition.language ?? undefined}
              pattern="[A-Za-z]{2,3}"
              maxLength={3}
              placeholder="es"
              required={false}
            />
          </div>
        </fieldset>
      )}
    </>
  );
}

export function readBook(form: FormData, authors: string[]): BookValues {
  return { title: String(form.get('book-title') ?? '').trim(), authors };
}

export function readEdition(form: FormData, prefix = ''): EditionCorrection {
  const text = (name: string) => String(form.get(`${prefix}${name}`) ?? '').trim() || undefined;
  const year = text('publishedYear');

  return {
    title: text('edition-title') ?? '',
    subtitle: text('subtitle'),
    publisher: text('publisher'),
    publishedYear: year ? Number(year) : undefined,
    language: text('language')?.toLowerCase(),
  };
}
