// The tool's text, one catalog per bucket, merged into one i18next instance. English is the default language and the
// fallback for any key another language lacks.
import { createInstance, type i18n } from "i18next";
import app from "./messages/en.json";
import { messages as gallery } from "../gallery/ui.ts";
import { messages as sessions } from "../sessions/ui.ts";

export const DEFAULT_LOCALE = "en";
export const resources = { en: { translation: { ...app, ...sessions, ...gallery } } };

/** A ready i18next instance for one locale. Interpolated values are escaped by React, not by i18next. */
export function createI18n(locale = DEFAULT_LOCALE): i18n {
  const instance = createInstance();
  void instance.init({ lng: locale, fallbackLng: DEFAULT_LOCALE, resources, interpolation: { escapeValue: false }, initAsync: false });
  return instance;
}
