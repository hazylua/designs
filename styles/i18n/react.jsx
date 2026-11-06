// The thin React binding over ./core.js. Everything React-specific lives in this file, and it is small on purpose:
// swap the UI framework and only this file is rewritten. Components use `useI18n()`; they never import i18next.
import { createContext, createElement, Fragment, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { applyDocumentLocale, createFormat, createI18n, locales, parseRich } from "./core.js";

export { locales };

const I18nContext = createContext(null);

export function I18nProvider({ initialLocale = "en", children }) {
  const [i18n] = useState(() => createI18n(initialLocale));

  // The active locale lives in i18next; React subscribes to it instead of keeping a second copy.
  const subscribe = useMemo(
    () => (notify) => {
      i18n.on("languageChanged", notify);
      return () => i18n.off("languageChanged", notify);
    },
    [i18n],
  );
  // The same getter is the server snapshot, so server rendering and hydration see the locale the instance was created with.
  const getLocale = useMemo(() => () => i18n.language, [i18n]);
  const locale = useSyncExternalStore(subscribe, getLocale, getLocale);

  useEffect(() => applyDocumentLocale(i18n), [i18n, locale]);

  const value = useMemo(() => {
    const t = (key, values) => i18n.t(key, values);
    /**
     * Text with <b>…</b> rendered as <strong> and <m>…</m> (technical text) as a mono, left-to-right, isolated <span>:
     * the same element and class as `Mono` in react/components.jsx, so the two always look alike.
     */
    const rich = (key, values) =>
      createElement(
        Fragment,
        null,
        parseRich(t(key, values)).map((run, i) => {
          if (run.bold) return createElement("strong", { key: i }, run.text);
          if (run.mono)
            return createElement("span", { key: i, dir: "ltr", className: "mono" }, run.text);
          return run.text;
        }),
      );
    /** The same message as plain runs, for a plain module to draw, such as common/status-area.js. */
    const runs = (key, values) => parseRich(t(key, values));
    return { locale, setLocale: (next) => i18n.changeLanguage(next), dir: i18n.dir(locale), t, rich, runs, format: createFormat(locale) };
  }, [i18n, locale]);

  return createElement(I18nContext.Provider, { value }, children);
}

export const useI18n = () => useContext(I18nContext);
