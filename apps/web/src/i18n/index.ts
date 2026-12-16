import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import { en } from './locales/en';
import { es } from './locales/es';

export const LANGUAGES = ['es', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const resources = {
  es: { translation: es },
  en: { translation: en },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: LANGUAGES,
    // Any other language gets English.
    fallbackLng: 'en',
    // 'es-ES' and 'es-MX' are just 'es'.
    load: 'languageOnly',
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'language',
      caches: ['localStorage'],
    },
    // React already escapes what it renders.
    interpolation: { escapeValue: false },
  });

const updateDocumentLanguage = (language: string) => {
  document.documentElement.lang = language;
};

updateDocumentLanguage(i18n.resolvedLanguage ?? 'en');
i18n.on('languageChanged', updateDocumentLanguage);
