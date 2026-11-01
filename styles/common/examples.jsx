// Shared building blocks of the common DNA, used by both categories. React + Tailwind v4, tokens in ../tokens.css.
// Copy and adapt; do not import into an app. Rules every example follows: text comes from the message catalog through the
// wrapper in ../i18n (never inline); only logical utilities (ps-, pe-, border-s-, text-start, text-end...); technical text
// is always mono.
import { useEffect, useState } from "react";
import { locales, useI18n } from "../i18n/react.jsx";

export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * Technical text: numbers, ids, paths, hosts, versions, timestamps, codes, log lines, tickers. Always mono, always
 * left-to-right (even inside a right-to-left sentence), always tabular. Prose is never mono.
 */
export function Mono({ children, className = "" }) {
  return (
    <code dir="ltr" className={`font-mono tabular-nums ${className}`}>
      {children}
    </code>
  );
}

const tones = {
  neutral: "bg-surface-2 text-muted",
  active: "bg-accent/12 text-accent",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
};

/**
 * Status chip. The text always says the state; color only reinforces it. The label is centered on both axes: a fixed 20px
 * box, flex centering, line-height 1, and (where supported) the line trimmed to cap height so Latin text sits optically
 * centered. `mono` for technical labels (versions, locale codes, log levels).
 */
export function Chip({ tone = "neutral", mono = false, children }) {
  return (
    <span
      className={`inline-flex h-5 items-center justify-center rounded-full px-2 text-meta leading-none font-semibold whitespace-nowrap [text-box:trim-both_cap_alphabetic] ${mono ? "font-mono" : ""} ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/**
 * Signed change with a direction glyph. Direction is carried by the glyph, the sign in the text and a screen-reader label,
 * never by color alone. `children` is already formatted for the locale (see `format.signed`); `label` comes from the catalog.
 * `tone` says whether the change is good (success), bad (danger) or neutral (muted); it defaults to up = good, down = bad.
 * Set it explicitly where down is good (error rate, latency).
 */
export function Delta({ direction, tone, label, children }) {
  const kind = tone ?? { up: "success", down: "danger", flat: "muted" }[direction];
  const color = { success: "text-success", danger: "text-danger", muted: "text-muted" }[kind];
  const glyph = { up: "▲", down: "▼", flat: "–" }[direction];
  return (
    <span className={`inline-flex items-baseline gap-1 font-mono tabular-nums ${color}`} dir="ltr">
      <span aria-hidden className="text-[0.7em]">{glyph}</span>
      <span className="sr-only">{label}</span>
      {children}
    </span>
  );
}

/** One key figure: label, mono value, optional unit and change. `stale` keeps the last value on screen at reduced opacity. `children` goes below (a Meter, for example). */
export function Stat({ label, value, unit, delta, stale = false, children }) {
  return (
    <div className={`grid content-start gap-1 rounded-ctl border border-border bg-surface px-3 py-2 ${stale ? "opacity-70" : ""}`}>
      <span className="text-meta text-muted">{label}</span>
      <span className="flex items-baseline gap-1">
        <Mono className="text-title font-semibold">{value}</Mono>
        {unit && <Mono className="text-small text-muted">{unit}</Mono>}
      </span>
      {delta && <span className="text-small">{delta}</span>}
      {children}
    </div>
  );
}

/** Proportion bar, 6px. The number it stands for always sits next to it; the bar is a hint, not the data. */
export function Meter({ value, max = 1, label, tone = "accent" }) {
  const fill = { accent: "bg-accent", success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[tone];
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-1.5 w-full overflow-hidden rounded-sm bg-surface-2">
      <div className={`h-full ${fill}`} style={{ inlineSize: `${pct}%` }} />
    </div>
  );
}

/** Titled container: a surface-2 header band over a surface body. `flush` removes the body padding (for a table). */
export function Panel({ title, actions, flush = false, children }) {
  return (
    <section className="grid min-w-0 content-start overflow-hidden rounded-ctl border border-border bg-surface">
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-3 py-1">
        <h2 className="text-body font-semibold">{title}</h2>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={flush ? "" : "p-3"}>{children}</div>
    </section>
  );
}

/**
 * Table. `columns`: [{ key, label, numeric?, mono? }]. Cell values arrive already formatted for the locale. Text aligns to
 * the start; numeric columns to the end, in mono. A column marked `mono` holds technical text (ids, hosts, hashes).
 * The table scrolls sideways inside its own container, never the page.
 */
export function Table({ columns, rows, rowKey = "id", compact = false }) {
  const pad = compact ? "px-2 py-1" : "px-3 py-1.5";
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-surface-2 text-meta font-semibold text-muted">
            {columns.map((c) => (
              <th key={c.key} className={`${pad} ${c.numeric ? "text-end" : "text-start"}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[rowKey]} className="border-t border-border">
              {columns.map((c) => (
                <td
                  key={c.key}
                  dir={c.mono || c.numeric ? "ltr" : "auto"}
                  className={`${pad} ${c.numeric ? "text-end" : "text-start"} ${c.mono || c.numeric ? "font-mono text-small tabular-nums" : ""}`}
                >
                  {r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Segmented picker (theme, mode, language): real radios, hidden only visually. Option labels are already localized
 * by the caller. The caller stores the choice (localStorage, for example) and applies it; see `useThemeAttributes`.
 */
export function Segmented({ legend, value, options, onChange }) {
  return (
    <fieldset className="m-0 inline-flex rounded-ctl border border-border bg-surface-2 p-0.5">
      <legend className="sr-only">{legend}</legend>
      {options.map(([val, label]) => (
        <label key={val} className="relative cursor-pointer">
          <input
            type="radio"
            name={legend}
            value={val}
            checked={value === val}
            onChange={() => onChange(val)}
            className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
          />
          <span className="block rounded-sm px-3 py-0.5 text-muted peer-checked:bg-surface peer-checked:text-fg peer-checked:ring-1 peer-checked:ring-border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-focus">
            {label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/**
 * Applies theme and mode to <html>. "system" removes the attribute and the browser decides.
 * Language and direction are applied by the I18nProvider. Available themes: see the /styles README.
 */
export function useThemeAttributes(theme, mode) {
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (mode === "system") delete document.documentElement.dataset.mode;
    else document.documentElement.dataset.mode = mode;
  }, [mode]);
}

/**
 * The three pickers every app offers, in the header's action bar: Theme, Mode and Language. The choices are local preferences
 * (store them yourself, for example in localStorage, and apply them before first paint). Language names are written in their
 * own language so a user can always find theirs.
 */
export function Preferences() {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useState("neutral");
  const [mode, setMode] = useState("system");
  useThemeAttributes(theme, mode);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented legend={t("theme.label")} value={theme} onChange={setTheme} options={[["neutral", t("theme.neutral")], ["teal-warm", t("theme.tealWarm")]]} />
      <Segmented legend={t("mode.label")} value={mode} onChange={setMode} options={[["system", t("mode.system")], ["light", t("mode.light")], ["dark", t("mode.dark")]]} />
      <Segmented legend={t("locale.label")} value={locale} onChange={setLocale} options={Object.entries(locales).map(([id, l]) => [id, l.name])} />
    </div>
  );
}
