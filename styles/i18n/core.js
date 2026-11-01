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
 * Splits catalog text into runs: plain, bold (`<b>`) and technical (`<m>`, for ids, hosts, paths, numbers):
 * "a <b>b</b> <m>c</m>" → [{text:"a "},{text:"b",bold:true},{text:" "},{text:"c",mono:true}].
 * The UI layer decides how to render a run; the catalog only marks it, so a translator can move the tags.
 */
export function parseRich(text) {
  return text
    .split(/(<b>.*?<\/b>|<m>.*?<\/m>)/)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("<b>")) return { text: part.slice(3, -4), bold: true };
      if (part.startsWith("<m>")) return { text: part.slice(3, -4), mono: true };
      return { text: part };
    });
}

/**
 * Formats for a locale, all from Intl. The pseudo-locale formats like English. Every function takes a raw value and
 * returns display text, so a component never formats by hand:
 *   number(n)          grouping and decimal mark          compact(n)         12.4K, 1.2M
 *   decimal(n, d)      fixed digits (d defaults to 2)     signed(n, d)       +1.25, -0.40 (zero has no sign)
 *   signedPercent(f)   0.0125 -> +1.25%
 *   percent(fraction)  0.054 -> 5.4%                      currency(n, code)  USD 1,234.50 in the locale's own order
 *   unit(n, unit)      12 ms, 3 h, 2.4 GB/s (Intl unit ids) time(date)       14:02:07, 24-hour
 */
export function createFormat(locale) {
  const l = locale === "en-XA" ? "en" : locale;
  const nf = (options) => new Intl.NumberFormat(l, options);
  const number = nf();
  const compact = nf({ notation: "compact", maximumFractionDigits: 1 });
  const time = new Intl.DateTimeFormat(l, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  return {
    number: (n) => number.format(n),
    compact: (n) => compact.format(n),
    decimal: (n, digits = 2) => nf({ minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
    signed: (n, digits = 2) => nf({ minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(n),
    signedPercent: (fraction, digits = 2) =>
      nf({ style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(fraction),
    percent: (fraction, digits = 1) => nf({ style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(fraction),
    currency: (n, currency, digits = 2) =>
      nf({ style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
    unit: (n, unit, digits = 0) =>
      nf({ style: "unit", unit, unitDisplay: "narrow", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
    time: (date) => time.format(date),
  };
}
