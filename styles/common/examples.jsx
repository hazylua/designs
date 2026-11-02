// Shared building blocks of the common DNA, used by both categories. React + Tailwind v4, tokens in ../tokens.css.
// Copy and adapt; do not import into an app. Rules every example follows: text comes from the message catalog through the
// wrapper in ../i18n (never inline); only logical utilities (ps-, pe-, border-s-, text-start, text-end...); technical text
// is always mono.
//
// Component conventions (after Tailwind Catalyst, keeping this system's look):
// - One element per component. Every component accepts `className`, appended last on its outermost element through `cx`,
//   and spreads the remaining props (`...props`) on that element.
// - Composition with `data-slot` (`control`, `label`, `description`, `error`, `legend`, `icon`): the parent spaces its
//   children with `[&>[data-slot=…]+[data-slot=…]]:mt-*` selectors; children carry no margins of their own.
// - Tones are `TONES`, everywhere. `glow` is a tone string or empty, never a boolean.
// - Hover and focus are native pseudo-classes (`hover:`, `focus-visible:`), not Headless UI's `data-hover`/`data-focus`:
//   HTML first means no state may need script. App state uses `aria-*` and `data-*` attributes.
import { Children, createContext, isValidElement, useContext, useEffect, useId, useState } from "react";
import { locales, useI18n } from "../i18n/react.jsx";
import { icons } from "./icons.js";

/* ------------------------------------------------------------------ Helpers */

/** Joins the truthy class names. No dependency (Catalyst uses clsx; this is all we need). */
export const cx = (...classes) => classes.filter(Boolean).join(" ");

/** The only focus ring: 2px `--focus`, offset 2px. Every focusable element uses it. */
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** The same ring, drawn on a box whose visually hidden `peer` input takes the focus (radios, checkboxes). */
export const peerFocusRing = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus";

/** @deprecated Use `focusRing`. Kept as an alias until the next major version. */
export const focus = focusRing;

/**
 * Shared base for interactive elements (buttons, links styled as controls, toggles): pointer, the 120ms color transition,
 * disabled state (native `disabled` and `aria-disabled`), and the focus ring. Hover styles in a variant are written as
 * `enabled:hover:…` (or `hover:not-aria-disabled:…` on a link), so a disabled control does not react.
 */
export const control = cx(
  "cursor-pointer transition-colors",
  "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
  focusRing,
);

/** The five tones. Chip, Delta, Stat, Meter, notices, rails and `data-glow` take these names and no others. */
export const TONES = ["neutral", "accent", "success", "warning", "danger"];

/** Load thresholds (fractions of max), also the Meter tick marks: 75% warns, 90% is critical. */
export const LOAD_MARKS = [0.75, 0.9];

/**
 * The one comparator for load-like ratios (CPU, memory, context window): ≥ 0.9 danger, ≥ 0.75 warning, else `base`.
 * `base` is `accent` because a meter under its thresholds is a proportion, not a state; pass `success` where low means healthy.
 */
export const loadTone = (ratio, base = "accent") => (ratio >= LOAD_MARKS[1] ? "danger" : ratio >= LOAD_MARKS[0] ? "warning" : base);

/**
 * Enlarges the hit area of a small control to at least 40×40px on coarse pointers (touch), without changing its layout.
 * Put it inside the control; the host needs `relative`. Centered with logical insets: in right-to-left `start-1/2` is the right
 * edge, so the horizontal translate flips sign.
 */
export function TouchTarget() {
  return (
    <span
      aria-hidden="true"
      data-slot="touch-target"
      className="absolute start-1/2 top-1/2 hidden size-[max(100%,2.5rem)] -translate-1/2 rtl:translate-x-1/2 pointer-coarse:block"
    />
  );
}

/**
 * The single routing seam: every link in the examples renders through here. To use a router, swap the `<a>` below for the
 * router's link component; nothing else changes.
 */
export function Link({ className, ...props }) {
  return <a {...props} className={cx(focusRing, className)} />;
}

/* ------------------------------------------------------------------ Text */

/** Page or dialog title. `level` picks the element (h1–h6); the look stays the same. */
export function Heading({ level = 1, className, ...props }) {
  const Tag = `h${level}`;
  return <Tag {...props} className={cx("text-title font-semibold text-fg", className)} />;
}

/** Section title (panels, groups). `level` picks the element (h2 by default). */
export function Subheading({ level = 2, className, ...props }) {
  const Tag = `h${level}`;
  return <Tag {...props} className={cx("text-body font-semibold text-fg", className)} />;
}

/**
 * Technical text: numbers, ids, paths, hosts, versions, timestamps, codes, log lines, tickers. Always mono, always
 * left-to-right and isolated (even inside a right-to-left sentence), always tabular. Prose is never mono.
 */
export function Mono({ className, ...props }) {
  return <span dir="ltr" {...props} className={cx("font-mono tabular-nums [unicode-bidi:isolate]", className)} />;
}

/* ------------------------------------------------------------------ Icon and brand */

/** Sizes: 10px beside small data, 16px in controls (default), 20px for primary glyphs such as send. No other size. */
const ICON_SIZES = [10, 16, 20];

/**
 * An SVG icon from ./icons.js. Never use a Unicode character as an icon. Decorative by default (`aria-hidden`); pass `title`
 * (catalog text) when the icon stands alone. It takes the text color and aligns with the line it sits on.
 */
export function Icon({ name, size = 16, title, className, ...props }) {
  const icon = icons[name];
  const px = ICON_SIZES.includes(size) ? size : 16;
  return (
    <svg
      viewBox="0 0 24 24"
      width={px}
      height={px}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      fill={icon.fill ? "currentColor" : "none"}
      stroke={icon.fill ? "none" : "currentColor"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-slot="icon"
      {...props}
      className={cx("shrink-0", className)}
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
export function Brand({ name, className, ...props }) {
  const parts = (
    <>
      <span className="brand__hazy">hazy</span>
      <span className="brand__lua">lua</span>
      <span className="brand__proto">://</span>
      {name && <span className="brand__name">{name}</span>}
    </>
  );
  return props.href != null ? (
    <Link {...props} className={cx("brand rounded-sm", className)}>{parts}</Link>
  ) : (
    <span {...props} className={cx("brand", className)}>{parts}</span>
  );
}

/* ------------------------------------------------------------------ Status */

const chipTones = {
  neutral: "bg-surface-2 text-muted",
  accent: "bg-accent/12 text-accent",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
};

/**
 * Status chip. The text always says the state; color only reinforces it. The label is centered on both axes: a fixed 20px
 * box, flex centering, line-height 1, and (where supported) the line trimmed to cap height so Latin text sits optically
 * centered. `mono` for technical labels (versions, locale codes, log levels). `tone` is one of `TONES`.
 */
export function Chip({ tone = "neutral", mono = false, glow, className, ...props }) {
  return (
    <span
      data-tone={tone}
      data-glow={glow || undefined}
      {...props}
      className={cx(
        "inline-flex h-5 items-center justify-center rounded-full px-2 text-meta leading-none font-semibold whitespace-nowrap [text-box:trim-both_cap_alphabetic]",
        mono && "font-mono tabular-nums",
        chipTones[tone] ?? chipTones.neutral,
        className,
      )}
    />
  );
}

const textTones = { neutral: "text-muted", accent: "text-accent", success: "text-success", warning: "text-warning", danger: "text-danger" };

/**
 * Signed change with an SVG direction icon (never a Unicode triangle). Direction is carried by the icon, the sign in the text
 * and a screen-reader label, never by color alone. The icon and the text share one vertical center. `children` is already
 * formatted for the locale (see `format.signed`); `label` comes from the catalog. `tone` says whether the change is good
 * (success), bad (danger) or neither (neutral); it defaults to up = good, down = bad. Set it where down is good (error rate, latency).
 */
export function Delta({ direction, tone, label, className, children, ...props }) {
  const kind = tone ?? { up: "success", down: "danger", flat: "neutral" }[direction];
  const icon = { up: "deltaUp", down: "deltaDown", flat: "deltaFlat" }[direction];
  return (
    <span
      dir="ltr"
      data-tone={kind}
      {...props}
      className={cx("inline-flex items-center gap-1 font-mono leading-none font-semibold tabular-nums [unicode-bidi:isolate]", textTones[kind] ?? textTones.neutral, className)}
    >
      <Icon name={icon} size={10} />
      <span className="sr-only">{label}</span>
      {children}
    </span>
  );
}

/**
 * One key figure: a muted label, the value in mono at full strength, an optional unit and change. Hierarchy does the work: the
 * label is small and muted, the value is the heaviest thing in the tile, a state-bearing value may take its tone color.
 * `stale` keeps the last value on screen at `--opacity-stale`; `loading` waves the value; `glow` (a tone) adds the optional halo;
 * `children` goes below (a Meter, for example).
 */
export function Stat({ label, value, unit, delta, tone, stale = false, loading = false, glow, className, children, ...props }) {
  const valueTone = tone && tone !== "neutral" ? textTones[tone] : "text-fg";
  return (
    <div
      data-glow={glow || undefined}
      data-stale={stale || undefined}
      aria-busy={loading || undefined}
      {...props}
      className={cx("grid content-start gap-1 rounded-ctl border border-border bg-surface px-3 py-2", stale && "opacity-(--opacity-stale)", className)}
    >
      <span className="text-meta tracking-[0.02em] text-muted">{label}</span>
      <span className="flex items-baseline gap-1.5">
        <Mono className={cx("text-title leading-none font-semibold", loading ? "wave-text" : valueTone)}>{value}</Mono>
        {unit && <Mono className="text-small text-muted">{unit}</Mono>}
      </span>
      {delta && <span className="text-small">{delta}</span>}
      {children}
    </div>
  );
}

const meterFills = { neutral: "bg-muted", accent: "bg-accent", success: "bg-success", warning: "bg-warning", danger: "bg-danger" };

/**
 * Proportion bar, 8px: an inset track, a fill with fine diagonal hatching (`--hatch`, the work area's pattern), a bright cap
 * (`--meter-cap`) on its leading edge, and optional tick marks at thresholds (`marks`, fractions of max; see `LOAD_MARKS`).
 * `glow` (a tone, or empty) adds the optional soft halo through `data-glow`. With `caption` and `display` it also draws its own
 * label row: the caption at the start in muted text, the formatted number at the end in mono, in the tone color when the tone
 * is warning or danger. Without them it is just the bar, for use inside table cells, where the number sits beside it. The bar is
 * a hint; the number is the data, and `display` is also the value read by assistive technology (`aria-valuetext`).
 */
export function Meter({ value, max = 1, label, tone = "accent", caption, display, marks = [], glow, className, ...props }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const displayTone = { warning: "text-warning", danger: "text-danger" }[tone] ?? "text-fg";
  return (
    <div {...props} className={cx("grid w-full gap-1", className)}>
      {(caption || display) && (
        <div className="flex items-baseline justify-between gap-3 text-small">
          <span className="text-muted">{caption}</span>
          <Mono className={cx("font-semibold", displayTone)}>{display}</Mono>
        </div>
      )}
      <div
        role="meter"
        aria-label={label ?? caption}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={display}
        className="relative h-2 w-full overflow-hidden rounded-sm bg-surface-2 shadow-[inset_0_0_0_1px_var(--border)]"
      >
        <div
          data-glow={glow || undefined}
          className={cx("relative h-full rounded-sm bg-(image:--hatch)", meterFills[tone] ?? meterFills.accent)}
          style={{ inlineSize: `${pct}%` }}
        >
          <span aria-hidden="true" className="absolute inset-y-0 end-0 w-0.5 bg-(--meter-cap)" />
        </div>
        {marks.map((m) => (
          <span key={m} aria-hidden="true" className="absolute inset-y-0 w-px bg-border-strong/60" style={{ insetInlineStart: `${m * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Containers */

/** The header band of a titled container. Shared with DataCard (utility-apps) so every card header has the same height. */
export const panelHeader =
  "flex min-h-9 flex-wrap items-center justify-between gap-2 rounded-t-[inherit] border-b border-border bg-surface-2 px-3 py-1";

/**
 * Titled container: a surface-2 header band over a surface body, labelled by its title. `flush` removes the body padding (for a
 * table). `loading` waves the border while the panel's content is being fetched; `glow` (a tone) adds the optional halo.
 * `level` is the title's heading level (h2 by default).
 */
export function Panel({ title, actions, flush = false, loading = false, glow, level = 2, className, children, ...props }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      aria-busy={loading || undefined}
      data-glow={glow || undefined}
      {...props}
      className={cx("grid min-w-0 content-start rounded-ctl border border-border bg-surface", loading && "wave-border", className)}
    >
      <header className={panelHeader}>
        <Subheading level={level} id={titleId}>{title}</Subheading>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={cx("overflow-hidden rounded-b-[inherit]", !flush && "p-3")}>{children}</div>
    </section>
  );
}

/**
 * Table. `columns`: [{ key, label, numeric?, mono? }]. Cell values arrive already formatted for the locale. Text aligns to
 * the start; numeric columns to the end, in mono. A column marked `mono` holds technical text (ids, hosts, hashes); mono cells
 * never wrap (a host broken at its hyphens misreads). Cells keep
 * the document direction (so the columns line up with their headers in right-to-left); a mono value is wrapped in `Mono`, which
 * isolates it left-to-right, and a text value in `bdi`, which lets data pick its own direction.
 * The table scrolls sideways inside its own container, never the page.
 */
export function Table({ columns, rows, rowKey = "id", compact = false, className, ...props }) {
  const pad = compact ? "px-2 py-1" : "px-3 py-1.5";
  const cell = (c, v) => {
    if (typeof v !== "string" && typeof v !== "number") return v;
    return c.mono || c.numeric ? <Mono>{v}</Mono> : <bdi>{v}</bdi>;
  };
  return (
    <div {...props} className={cx("overflow-x-auto", className)}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-surface-2 text-meta font-semibold text-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cx(pad, c.numeric ? "text-end" : "text-start")}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[rowKey]} className="border-t border-border">
              {columns.map((c) => (
                <td key={c.key} className={cx(pad, c.numeric ? "text-end" : "text-start", (c.mono || c.numeric) && "font-mono text-small whitespace-nowrap tabular-nums")}>
                  {cell(c, r[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ Fields */
// Catalyst-style composition, one element each, no dependency. Field gives its label, description, error and control linked ids
// through context (Catalyst gets this from Headless UI), so `for` and `aria-describedby` work in server-rendered HTML with no script.
// The parent spaces its children through `data-slot`; children carry no margins.

const FieldContext = createContext(null);

/** Text of a disabled Field or fieldset dims once; the disabled control dims itself, so nothing is dimmed twice. */
const dimmed = "in-data-disabled:opacity-50 in-[fieldset:disabled]:opacity-50";

/** A group of related fields with a legend. */
export function Fieldset({ className, ...props }) {
  return (
    <fieldset
      {...props}
      className={cx(
        "m-0 min-w-0 border-0 p-0",
        "[&>[data-slot=legend]+[data-slot=description]]:mt-1 [&>*+[data-slot=control]]:mt-4",
        className,
      )}
    />
  );
}

export function Legend({ className, ...props }) {
  return <legend data-slot="legend" {...props} className={cx("p-0 text-body font-semibold text-fg", dimmed, className)} />;
}

/** Stacks fields with one shared gap. */
export function FieldGroup({ className, ...props }) {
  return <div data-slot="control" {...props} className={cx("grid gap-4", className)} />;
}

const isSlot = (children, type) => Children.toArray(children).some((c) => isValidElement(c) && c.type === type);

/**
 * One field: a Label, a control (Input, Select or Textarea), and optionally a Description and an ErrorMessage, as direct children.
 * An ErrorMessage marks the control `aria-invalid`. `disabled` disables the control.
 */
export function Field({ disabled = false, className, children, ...props }) {
  const id = useId();
  const hasDescription = isSlot(children, Description);
  const hasError = isSlot(children, ErrorMessage);
  const ctx = {
    controlId: `${id}-control`,
    labelId: `${id}-label`,
    descriptionId: `${id}-description`,
    errorId: `${id}-error`,
    describedBy: cx(hasDescription && `${id}-description`, hasError && `${id}-error`) || undefined,
    invalid: hasError,
    disabled,
  };
  return (
    <FieldContext.Provider value={ctx}>
      <div
        data-disabled={disabled || undefined}
        {...props}
        className={cx(
          "grid min-w-0",
          "[&>[data-slot=label]+[data-slot=control]]:mt-1.5 [&>[data-slot=label]+[data-slot=description]]:mt-0.5",
          "[&>[data-slot=description]+[data-slot=control]]:mt-1.5 [&>[data-slot=control]+[data-slot=description]]:mt-1.5",
          "[&>[data-slot=control]+[data-slot=error]]:mt-1.5 [&>[data-slot=description]+[data-slot=error]]:mt-1",
          className,
        )}
      >
        {children}
      </div>
    </FieldContext.Provider>
  );
}

export function Label({ className, ...props }) {
  const field = useContext(FieldContext);
  return (
    <label
      data-slot="label"
      id={field?.labelId}
      htmlFor={field?.controlId}
      {...props}
      className={cx("text-small font-semibold text-fg select-none", dimmed, className)}
    />
  );
}

export function Description({ className, ...props }) {
  const field = useContext(FieldContext);
  return <p data-slot="description" id={field?.descriptionId} {...props} className={cx("m-0 text-small text-muted", dimmed, className)} />;
}

export function ErrorMessage({ className, ...props }) {
  const field = useContext(FieldContext);
  return <p data-slot="error" data-tone="danger" id={field?.errorId} {...props} className={cx("m-0 text-small text-danger", className)} />;
}

/** Shared look of text controls: always-visible `--border-strong` outline, 28px tall, 16px text on touch screens. */
const fieldControl = cx(
  "block w-full min-w-0 rounded-ctl border border-border-strong bg-surface px-2 text-body text-fg pointer-coarse:text-prose",
  "placeholder:text-muted aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50",
  focusRing,
);

/** Props a control takes from its Field; its own props win. */
function useFieldControl(props) {
  const field = useContext(FieldContext);
  if (!field) return props;
  return {
    id: field.controlId,
    "aria-describedby": field.describedBy,
    "aria-invalid": field.invalid || undefined,
    disabled: field.disabled || undefined,
    ...props,
  };
}

export function Input({ className, type = "text", ...props }) {
  return <input data-slot="control" type={type} {...useFieldControl(props)} className={cx(fieldControl, "h-(--control-h)", className)} />;
}

/** Native select: works without script and keeps the platform's own list on touch screens. */
export function Select({ className, ...props }) {
  return <select data-slot="control" {...useFieldControl(props)} className={cx(fieldControl, "h-(--control-h) cursor-pointer", className)} />;
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea data-slot="control" rows={rows} {...useFieldControl(props)} className={cx(fieldControl, "min-h-(--control-h) py-1", className)} />;
}

/* ------------------------------------------------------------------ Preferences */

/**
 * Segmented picker (theme, mode, language): real radios, hidden only visually, 28px tall. Option labels are already localized
 * by the caller. `name` is the stable form field name (`mode`, `locale`), never the localized legend. With `langs`, each label is
 * a language name written in its own language and gets `lang` (the option id) and `dir="auto"`.
 */
export function Segmented({ name, legend, value, options, onChange, langs = false, className, ...props }) {
  return (
    <fieldset {...props} className={cx("m-0 inline-flex h-(--control-h) min-w-0 rounded-ctl border border-border bg-surface-2 p-0.5", className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map(([val, label]) => (
        <label key={val} className="relative flex cursor-pointer">
          <input
            type="radio"
            name={name}
            value={val}
            checked={value === val}
            onChange={() => onChange?.(val)}
            className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
          />
          <span
            lang={langs ? val : undefined}
            dir={langs ? "auto" : undefined}
            className={cx(
              "flex items-center rounded-sm px-3 leading-none text-muted transition-colors hover:text-fg",
              "peer-checked:bg-surface peer-checked:text-fg peer-checked:ring-1 peer-checked:ring-border",
              peerFocusRing,
            )}
          >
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

/** Palettes the app offers (ids of themes/*.css). One today: the picker is hidden until a second is added. */
const themes = ["neutral"];

/** The pseudo-locale is for testing layouts, never for users: listed only in development or with `showPseudo`. */
const PSEUDO_LOCALE = "en-XA";
const isDev = Boolean(import.meta.env?.DEV);

/**
 * The three pickers every app offers, in the header's action bar: Theme, Mode and Language. HTML first: it is a form
 * (`method="post"`, `action` defaults to the current page) with the fields `theme`, `mode` and `locale`; without script the
 * Apply button submits it and the server stores the choice in a cookie and renders the page with it (`theme` and `mode` are
 * then passed back in as the initial values). With script each change applies at once and the button is hidden.
 * Language names are written in their own language so a user can always find theirs.
 */
export function Preferences({ action, theme: initialTheme = "neutral", mode: initialMode = "system", showPseudo = isDev, className, ...props }) {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useState(initialTheme);
  const [mode, setMode] = useState(initialMode);
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => setEnhanced(true), []);
  useThemeAttributes(theme, mode);
  const languages = Object.entries(locales).filter(([id]) => showPseudo || id !== PSEUDO_LOCALE || id === locale);
  return (
    <form method="post" action={action} {...props} className={cx("flex flex-wrap items-center gap-2", className)}>
      {/* The theme picker appears only when more than one palette exists. Add an entry here (and a catalog key) with each new theme. */}
      {themes.length > 1 ? (
        <Segmented name="theme" legend={t("theme.label")} value={theme} onChange={setTheme} options={themes.map((id) => [id, t(`theme.${id}`)])} />
      ) : (
        <input type="hidden" name="theme" value={theme} />
      )}
      <Segmented
        name="mode"
        legend={t("mode.label")}
        value={mode}
        onChange={setMode}
        options={[["system", t("mode.system")], ["light", t("mode.light")], ["dark", t("mode.dark")]]}
      />
      <Segmented name="locale" legend={t("locale.label")} value={locale} onChange={setLocale} langs options={languages.map(([id, l]) => [id, l.name])} />
      <button
        type="submit"
        hidden={enhanced}
        className={cx(control, "h-(--control-h) rounded-ctl border border-border bg-surface px-3 text-body text-fg enabled:hover:border-border-strong")}
      >
        {t("prefs.apply")}
      </button>
    </form>
  );
}
