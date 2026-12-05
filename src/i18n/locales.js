// src/i18n/locales.js
// Available locale registry for EvalBee Clone (P0.4). Only 'en' ships a
// catalog today; adding a catalog in Phase 5 is the only change needed to
// make a locale selectable (plan/04 §4.3).

export const AVAILABLE_LOCALES = ['en'];

export const LOCALE_LABELS = {
  en: 'English',
};

export function localeLabel(locale) {
  return LOCALE_LABELS[locale] ?? locale;
}
