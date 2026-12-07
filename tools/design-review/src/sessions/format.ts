import { useMemo } from "react";
import { useTranslation } from "react-i18next";

/** A date and time in the screen's language. */
export function useDate(): (iso: string | null | undefined) => string {
  const { i18n } = useTranslation();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" });
    return (iso) => (iso ? format.format(new Date(iso)) : "");
  }, [i18n.language]);
}

/** A whole number in the screen's language. */
export function useNumber(): (n: number) => string {
  const { i18n } = useTranslation();
  return useMemo(() => new Intl.NumberFormat(i18n.language).format, [i18n.language]);
}

/** A list joined the way the screen's language joins one ("a, b and c"). */
export function useListFormat(): (items: string[]) => string {
  const { i18n } = useTranslation();
  return useMemo(() => {
    const format = new Intl.ListFormat(i18n.language, { style: "long", type: "conjunction" });
    return (items) => format.format(items);
  }, [i18n.language]);
}
