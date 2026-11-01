// Framework-agnostic internationalization core. No React, no JSX: this file runs in any JavaScript environment with a DOM
// (Vue, Svelte, Angular, web components, plain pages). It wraps i18next, so the rest of the app depends on this small
// API and not on i18next itself; react.jsx is the only place that knows React.
//
// What it guarantees (the contract in STYLES.md):
//   - text is addressed by identifier, with named placeholders and CLDR plural forms;
//   - numbers, dates and units come from Intl with the active locale;
//   - `lang` and `dir` on <html> follow the active locale;
//   - a missing translation falls back to English, then to the identifier.
import i18next from "i18next";
import { locales, resources } from "./messages.js";

export { locales };

/**
 * Creates an i18n instance. One per app (or per test). Resources are inline, so initialization is synchronous.
 * To load catalogs lazily, swap `resources` for a backend plugin; the rest of the API does not change.
 */
export function createI18n(locale = "en") {
  const i18n = i18next.createInstance();
  i18n.init({
    lng: locale,
    fallbackLng: "en",
    resources,
    keySeparator: false, // identifiers like "usage.tokens" are plain keys, not nested paths
    nsSeparator: false,
    interpolation: { escapeValue: false }, // the UI layer escapes; never inject catalog text as HTML
    returnNull: false,
    showSupportNotice: false, // silences the library's start-up console banner
    initAsync: false,
  });
  return i18n;
}

/** Sets <html lang> and <html dir> from the active locale. Call it at start-up and on every locale change. */
export function applyDocumentLocale(i18n, root = document.documentElement) {
  root.lang = i18n.language;
  root.dir = i18n.dir(i18n.language);
}

/**
 * Splits catalog text into plain and bold runs: "a <b>b</b> c" → [{text:"a "},{text:"b",bold:true},{text:" c"}].
 * The UI layer decides how to render a bold run; the catalog only marks it.
 */
export function parseRich(text) {
  return text
    .split(/(<b>.*?<\/b>)/)
    .filter(Boolean)
    .map((part) => (part.startsWith("<b>") ? { text: part.slice(3, -4), bold: true } : { text: part }));
}

/** Number formats for a locale, from Intl. The pseudo-locale formats like English. */
export function createFormat(locale) {
  const intlLocale = locale === "en-XA" ? "en" : locale;
  const number = new Intl.NumberFormat(intlLocale);
  const compact = new Intl.NumberFormat(intlLocale, { notation: "compact", maximumFractionDigits: 1 });
  return { number: (n) => number.format(n), compact: (n) => compact.format(n) };
}
