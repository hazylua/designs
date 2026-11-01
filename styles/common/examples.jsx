// Shared building blocks of the common DNA, used by both categories. React + Tailwind v4, tokens in ../tokens.css.
// Copy and adapt; do not import into an app. Rules every example follows: text comes from the message catalog through the
// wrapper in ../i18n (never inline); only logical utilities (ps-, pe-, border-s-, text-start, text-end...); technical text
// is always mono.
import { useEffect, useState } from "react";
import { locales, useI18n } from "../i18n/react.jsx";
import { icons } from "./icons.js";

export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * An SVG icon from ./icons.js. Never use a Unicode character as an icon. Decorative by default (`aria-hidden`); pass `title`
 * (catalog text) when the icon stands alone. It takes the text color and aligns with the line it sits on.
 */
export function Icon({ name, size = 16, title, className = "" }) {
  const icon = icons[name];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      fill={icon.fill ? "currentColor" : "none"}
      stroke={icon.fill ? "none" : "currentColor"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {title && <title>{title}</title>}
      <path d={icon.d} />
    </svg>
  );
}

/**
 * The wordmark: hazylua:// followed by the tool's name (`name`), as in https://host. "hazy" and "://" are neutral gray, "lua" is the
 * theme's accent, the name is the text color (the `.brand` rules in ../tokens.css). It is a proper name, not catalog text: it is never
 * translated, mirrored or set in mono. With `href` it is the link home. It inherits the font size of its parent.
 */
export function Brand({ name, href, className = "" }) {
  const parts = (
    <>
      <span className="brand__hazy">hazy</span>
      <span className="brand__lua">lua</span>
      <span className="brand__proto">://</span>
      {name && <span className="brand__name">{name}</span>}
    </>
  );
  return href ? (
    <a href={href} className={`brand rounded-sm ${focus} ${className}`}>{parts}</a>
  ) : (
    <span className={`brand ${className}`}>{parts}</span>
  );
}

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
export function Chip({ tone = "neutral", mono = false, glow, children }) {
  return (
    <span
      data-glow={glow}
      className={`inline-flex h-5 items-center justify-center rounded-full px-2 text-meta leading-none font-semibold whitespace-nowrap [text-box:trim-both_cap_alphabetic] ${mono ? "font-mono" : ""} ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/**
 * Signed change with an SVG direction icon (never a Unicode triangle). Direction is carried by the icon, the sign in the text
 * and a screen-reader label, never by color alone. The icon and the text share one vertical center. `children` is already
 * formatted for the locale (see `format.signed`); `label` comes from the catalog. `tone` says whether the change is good
 * (success), bad (danger) or neutral (muted); it defaults to up = good, down = bad. Set it where down is good (error rate, latency).
 */
export function Delta({ direction, tone, label, children }) {
  const kind = tone ?? { up: "success", down: "danger", flat: "muted" }[direction];
  const color = { success: "text-success", danger: "text-danger", muted: "text-muted" }[kind];
  const icon = { up: "deltaUp", down: "deltaDown", flat: "deltaFlat" }[direction];
  return (
    <span className={`inline-flex items-center gap-1 font-mono leading-none font-semibold tabular-nums ${color}`} dir="ltr">
      <Icon name={icon} size={10} />
      <span className="sr-only">{label}</span>
      {children}
    </span>
  );
}

/**
 * One key figure: a muted label, the value in mono at full strength, an optional unit and change. Hierarchy does the work: the
 * label is small and muted, the value is the heaviest thing in the tile, a state-bearing value may take its tone color.
 * `stale` keeps the last value on screen at reduced opacity; `loading` waves the value; `glow` adds the optional halo;
 * `children` goes below (a Meter, for example).
 */
export function Stat({ label, value, unit, delta, tone, stale = false, loading = false, glow, children }) {
  const valueTone = { success: "text-success", warning: "text-warning", danger: "text-danger" }[tone] ?? "text-fg";
  return (
    <div data-glow={glow} className={`grid content-start gap-1 rounded-ctl border border-border bg-surface px-3 py-2 ${stale ? "opacity-70" : ""}`}>
      <span className="text-meta tracking-[0.02em] text-muted">{label}</span>
      <span className="flex items-baseline gap-1.5">
        <Mono className={`text-title leading-none font-semibold ${loading ? "wave-text" : valueTone}`}>{value}</Mono>
        {unit && <Mono className="text-small text-muted">{unit}</Mono>}
      </span>
      {delta && <span className="text-small">{delta}</span>}
      {children}
    </div>
  );
}

const meterTones = { accent: "var(--accent)", success: "var(--success)", warning: "var(--warning)", danger: "var(--danger)" };

/**
 * Proportion bar, 8px: an inset track, a fill with fine diagonal hatching (the same pattern as the work area), a bright cap on
 * its leading edge, and optional tick marks at thresholds (`marks`, fractions of max). `glow` adds the optional soft halo.
 * With `caption` and `display` it also draws its own label row: the caption at the start in muted text, the formatted number at the
 * end in mono, in the tone color when the tone is warning or danger. Without them it is just the bar, for use inside table
 * cells, where the number sits beside it. The bar is a hint; the number is the data.
 */
export function Meter({ value, max = 1, label, tone = "accent", caption, display, marks = [], glow = false }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const color = meterTones[tone];
  const displayTone = { warning: "text-warning", danger: "text-danger" }[tone] ?? "text-fg";
  return (
    <div className="grid w-full gap-1">
      {(caption || display) && (
        <div className="flex items-baseline justify-between gap-3 text-small">
          <span className="text-muted">{caption}</span>
          <Mono className={`font-semibold ${displayTone}`}>{display}</Mono>
        </div>
      )}
      <div
        role="meter"
        aria-label={label ?? caption}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        className="relative h-2 w-full overflow-hidden rounded-sm bg-surface-2 shadow-[inset_0_0_0_1px_var(--border)]"
      >
        <div
          className="relative h-full rounded-sm"
          style={{
            inlineSize: `${pct}%`,
            backgroundColor: color,
            backgroundImage: "repeating-linear-gradient(135deg, transparent 0 3px, rgb(255 255 255 / 0.22) 3px 4px)",
            boxShadow: glow ? `0 0 10px 1px color-mix(in srgb, ${color} 55%, transparent)` : undefined,
          }}
        >
          <span aria-hidden className="absolute inset-y-0 end-0 w-0.5 bg-white/70" />
        </div>
        {marks.map((m) => (
          <span key={m} aria-hidden className="absolute inset-y-0 w-px bg-border-strong/60" style={{ insetInlineStart: `${m * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

/**
 * Titled container: a surface-2 header band over a surface body. `flush` removes the body padding (for a table).
 * `loading` waves the border while the panel's content is being fetched; `glow` adds the optional halo.
 */
export function Panel({ title, actions, flush = false, loading = false, glow, children }) {
  return (
    <section data-glow={glow} className={`grid min-w-0 content-start rounded-ctl border border-border bg-surface ${loading ? "wave-border" : ""}`}>
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-2 rounded-t-[inherit] border-b border-border bg-surface-2 px-3 py-1">
        <h2 className="text-body font-semibold">{title}</h2>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={`overflow-hidden rounded-b-[inherit] ${flush ? "" : "p-3"}`}>{children}</div>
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
/** Palettes the app offers (ids of themes/*.css). One today: the picker is hidden until a second is added. */
const themes = ["neutral"];

export function Preferences() {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useState("neutral");
  const [mode, setMode] = useState("system");
  useThemeAttributes(theme, mode);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* The theme picker appears only when more than one palette exists. Add an entry here (and a catalog key) with each new theme. */}
      {themes.length > 1 && <Segmented legend={t("theme.label")} value={theme} onChange={setTheme} options={themes.map((id) => [id, t(`theme.${id}`)])} />}
      <Segmented legend={t("mode.label")} value={mode} onChange={setMode} options={[["system", t("mode.system")], ["light", t("mode.light")], ["dark", t("mode.dark")]]} />
      <Segmented legend={t("locale.label")} value={locale} onChange={setLocale} options={Object.entries(locales).map(([id, l]) => [id, l.name])} />
    </div>
  );
}
