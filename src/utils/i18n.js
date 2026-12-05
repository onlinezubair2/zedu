// src/utils/i18n.js
// Catalog-based i18n for EvalBee Clone. The mechanism lives here; the
// English strings live in src/i18n/en.js and later catalogs land in Phase 5.
//
// Convention (README §5, plan/03 §3.4): every UI string comes through t(),
// never a literal. This module is the only place that knows how to find them.
//
// Public API:
//   t(key, params?)      look up `key` in the current locale; {name} in the
//                        value is replaced by params[name]; a missing key
//                        returns the key itself (never blank, never throws)
//                        and logs once for that key in that locale.
//   setLocale(locale)    switch the active locale
//   getLocale()          the active locale
//   setCatalog(locale, catalog)    register/replace a locale catalog
//   getCatalog(locale)  the catalog for `locale` (defaults to active)
//
// No runtime dependency; the app is pure ES modules + Vite.

import en from '../i18n/en.js';

const catalogs = { en };

let currentLocale = 'en';
const missingLog = new Set();

export function setCatalog(locale, catalog) {
  catalogs[locale] = catalog;
  return catalogs;
}

export function getCatalog(locale) {
  return catalogs[locale ?? currentLocale] ?? null;
}

export function setLocale(locale) {
  currentLocale = locale;
  return locale;
}

export function getLocale() {
  return currentLocale;
}

function logMissing(locale, key) {
  const id = `${locale}\u0000${key}`;
  if (missingLog.has(id)) {
    return;
  }
  missingLog.add(id);
  // eslint-disable-next-line no-console
  console.warn(`[i18n] missing translation for "${key}" in ${locale}`);
}

function interpolate(value, params) {
  if (!params) {
    return value;
  }
  return value.replace(/\{(\w+)\}/g, (match, name) => {
    return name in params ? String(params[name]) : match;
  });
}

export function t(key, params) {
  const value = getCatalog(currentLocale)?.[key];
  if (typeof value !== 'string') {
    logMissing(currentLocale, key);
    return key;
  }
  return interpolate(value, params);
}

export default { t, setLocale, getLocale, setCatalog, getCatalog };
