import { useTranslation } from 'react-i18next';

import { Segmented } from '../components/segmented';
import { LANGUAGES, type Language } from './index';

export function LanguagePicker() {
  const { t, i18n } = useTranslation();

  return (
    <Segmented<Language>
      label={t('language.label')}
      value={(i18n.resolvedLanguage as Language | undefined) ?? 'en'}
      options={LANGUAGES.map(language => ({
        value: language,
        label: language.toUpperCase(),
        name: t(`language.${language}`),
        lang: language,
      }))}
      onChange={language => i18n.changeLanguage(language)}
    />
  );
}
