import { useTranslation } from 'react-i18next';

import { LANGUAGES } from './index';

export function LanguagePicker({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation();

  return (
    <fieldset aria-label={t('language.label')} className={`flex gap-1 text-sm ${className}`}>
      {LANGUAGES.map(language => {
        const isCurrent = i18n.resolvedLanguage === language;

        return (
          <button
            key={language}
            type="button"
            lang={language}
            aria-label={t(`language.${language}`)}
            aria-pressed={isCurrent}
            className={`cursor-pointer rounded-full px-2.5 py-1 uppercase ${
              isCurrent ? 'bg-ink/15 font-semibold text-ink' : 'text-ink/60 hover:text-ink'
            }`}
            onClick={() => i18n.changeLanguage(language)}
          >
            {language}
          </button>
        );
      })}
    </fieldset>
  );
}
