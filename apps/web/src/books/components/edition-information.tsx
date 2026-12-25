import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useEditionInformation } from '../api';

const PANEL = 'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4';
const LONG_DESCRIPTION = 420;
const LINK = 'inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink';

export function EditionInformation({ isbn }: { isbn: string }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? 'en';
  const { data } = useEditionInformation(isbn, language);
  const [isExpanded, setIsExpanded] = useState(false);

  if (!data) {
    return null;
  }

  const {
    description,
    descriptionLanguage,
    descriptionSource,
    firstPublishedYear,
    pageCount,
    format,
    series,
  } = data;
  const details = [
    pageCount && [
      t('books.information.pages'),
      t('books.information.pageCount', { count: pageCount }),
    ],
    format && [t('books.information.format'), t(`books.information.formats.${format}`)],
    series && [t('books.information.series'), series],
    firstPublishedYear && [t('books.information.firstPublished'), String(firstPublishedYear)],
  ].filter((detail): detail is string[] => Boolean(detail));
  const isLong = (description?.length ?? 0) > LONG_DESCRIPTION;
  const otherLanguage =
    descriptionLanguage && descriptionLanguage !== language
      ? nameLanguage(descriptionLanguage, language)
      : undefined;

  if (!description && details.length === 0) {
    return null;
  }

  return (
    <section aria-label={t('books.information.title')} className={PANEL}>
      <h2 className="font-display font-medium text-[22px]">{t('books.information.title')}</h2>
      {description && (
        <div className="flex flex-col gap-2">
          {otherLanguage && (
            <p className="text-[13px] text-muted">
              {t(
                descriptionSource
                  ? 'books.information.textInLanguage'
                  : 'books.information.inLanguage',
                { language: otherLanguage },
              )}
            </p>
          )}
          <p
            lang={descriptionLanguage}
            className={`whitespace-pre-line text-[15px] leading-relaxed ${
              isLong && !isExpanded ? 'line-clamp-6' : ''
            }`}
          >
            {description}
          </p>
          {isLong && (
            <button
              type="button"
              aria-expanded={isExpanded}
              className="inline-flex min-h-11 cursor-pointer items-center self-start font-semibold text-accent text-sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {t(isExpanded ? 'books.information.readLess' : 'books.information.readMore')}
            </button>
          )}
          {descriptionSource && (
            <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
              <a href={descriptionSource.url} target="_blank" rel="noreferrer" className={LINK}>
                {t('books.information.fromWikipedia')}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={descriptionSource.licenseUrl}
                target="_blank"
                rel="noreferrer"
                className={LINK}
              >
                {descriptionSource.license}
              </a>
            </p>
          )}
        </div>
      )}
      {details.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-line border-t pt-3 text-[15px]">
          {details.map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-muted">{name}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-[12px] text-muted">{t('books.information.source')}</p>
    </section>
  );
}

export function nameLanguage(code: string, displayLanguage: string): string {
  try {
    return new Intl.DisplayNames([displayLanguage], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}
