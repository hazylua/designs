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
 * Formats for a locale, all from Intl with the active locale (never a fixed one). The pseudo-locale formats like English.
 * Every function takes a raw value and returns display text, so a component never formats by hand:
 *   number(n)            grouping and decimal mark              compact(n)          12.4K, 1.2M
 *   decimal(n, d)        fixed digits (d defaults to 2)         signed(n, d)        +1.25, -0.40 (zero has no sign)
 *   signedPercent(f)     0.0125 -> +1.25%                       percent(fraction)   0.054 -> 5.4%
 *   currency(n, code)    $1,234.50 in en, US$ 1.234,50 in pt-BR (the locale picks the symbol and its position)
 *   unit(n, unit)        12 ms, 3 h, 2.4 GB/s (Intl unit ids)
 *   time(date)           the locale's own clock: 2:02:07 PM in en, 14:02:07 in pt-BR
 *   timestamp(date)      technical time, always 24-hour: 14:02:07 (see the note on it below)
 *   date(value, opts)    Intl.DateTimeFormat options; defaults to { dateStyle: "medium" }: Nov 1, 2026
 *   relative(n, unit)    yesterday, in 3 hours, 5 minutes ago (numeric: "auto"; unit is "second" ... "year")
 *   ago(date, now)       6 minutes ago, yesterday: relative() in the largest unit that fits
 *   list(items, opts)    a, b, and c; opts are Intl.ListFormat's: { type: "conjunction" | "disjunction" | "unit", style }
 *   compare(a, b)        locale-aware string order, for sorting: names.sort(format.compare)
 */
export function createFormat(locale) {
  const l = locale === "en-XA" ? "en" : locale;
  // One formatter per distinct set of options, built on first use: Intl constructors are costly and values change often.
  const cache = new Map();
  const memo = (Ctor, options = {}) => {
    const key = `${Ctor.name}:${JSON.stringify(options)}`;
    if (!cache.has(key)) cache.set(key, new Ctor(l, options));
    return cache.get(key);
  };
  const nf = (options) => memo(Intl.NumberFormat, options);
  const fixed = (digits) => ({ minimumFractionDigits: digits, maximumFractionDigits: digits });
  return {
    number: (n) => nf().format(n),
    compact: (n) => nf({ notation: "compact", maximumFractionDigits: 1 }).format(n),
    decimal: (n, digits = 2) => nf(fixed(digits)).format(n),
    signed: (n, digits = 2) => nf({ ...fixed(digits), signDisplay: "exceptZero" }).format(n),
    signedPercent: (fraction, digits = 2) => nf({ style: "percent", ...fixed(digits), signDisplay: "exceptZero" }).format(fraction),
    percent: (fraction, digits = 1) => nf({ style: "percent", ...fixed(digits) }).format(fraction),
    currency: (n, currency, digits = 2) => nf({ style: "currency", currency, ...fixed(digits) }).format(n),
    unit: (n, unit, digits = 0) => nf({ style: "unit", unit, unitDisplay: "narrow", ...fixed(digits) }).format(n),
    // A time of day a person reads: the locale decides between a 12- and a 24-hour clock.
    time: (date) => memo(Intl.DateTimeFormat, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(date),
    // Technical timestamps (log lines, event and trade times) are data, not prose: they are compared with server logs and
    // other machines and sit in fixed-width mono columns, so they keep one 24-hour shape in every locale. The digits still
    // follow the locale. Use `time` for anything that is not technical text.
    timestamp: (date) =>
      memo(Intl.DateTimeFormat, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(date),
    date: (value, options = { dateStyle: "medium" }) => memo(Intl.DateTimeFormat, options).format(value),
    relative: (value, unit) => memo(Intl.RelativeTimeFormat, { numeric: "auto" }).format(value, unit),
    // How old a moment is, in the largest unit that fits: "6 minutes ago". For a freshness line, so an age is never left to mental math.
    ago: (date, now = Date.now()) => {
      const seconds = (new Date(date).getTime() - new Date(now).getTime()) / 1000;
      const abs = Math.abs(seconds);
      const [unit, size] = abs < 60 ? ["second", 1] : abs < 3600 ? ["minute", 60] : abs < 86400 ? ["hour", 3600] : ["day", 86400];
      return memo(Intl.RelativeTimeFormat, { numeric: "auto" }).format(Math.round(seconds / size), unit);
    },
    list: (items, options = {}) => memo(Intl.ListFormat, { type: "conjunction", style: "long", ...options }).format(items),
    compare: (a, b) => memo(Intl.Collator).compare(a, b),
  };
}
