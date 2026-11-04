// Shared building blocks of the common DNA, used by both categories. React + Tailwind v4, tokens in ../tokens.css.
// Copy and adapt; do not import into an app. Rules every example follows: text comes from the message catalog through the
// wrapper in ../i18n (never inline); only logical utilities (ps-, pe-, border-s-, text-start, text-end...); technical text
// is always mono.
//
// Component conventions (after Tailwind Catalyst, keeping this system's look):
// - One element per component. Every component accepts `className`, appended last on its outermost element through `cx`,
//   and spreads the remaining props (`...props`) on that element.
// - Composition with `data-slot` (`control`, `label`, `description`, `error`, `legend`, `field-group`, `icon`): the
//   spacing between siblings is one set of rules in tokens.css; children carry no margins of their own.
// - Tones are `TONES`, everywhere. `glow` is a tone string or empty, never a boolean.
// - Hover and focus are native pseudo-classes (`hover:`, `focus-visible:`), not Headless UI's `data-hover`/`data-focus`:
//   HTML first means no state may need script. App state uses `aria-*` and `data-*` attributes.
import { Children, createContext, isValidElement, useContext, useEffect, useId, useState } from "react";
import { locales, useI18n } from "../i18n/react.jsx";
import { areaPath, chartScale, labelsCollide, lastPoint, linePath, nearestIndex, pointsOf, sparkPaths, trendOf, xAt, xTickIndexes, yAt } from "./chart.js";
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

/**
 * False in the server's HTML and on the first render, true once script runs. For what only script can do (a Copy button) and for what
 * only matters without it (an Apply button): the two renders match, so hydration is clean.
 */
export function useEnhanced() {
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => setEnhanced(true), []);
  return enhanced;
}

/* ------------------------------------------------------------------ Text */

/** Page or dialog title. `level` picks the element (h1–h6); the look stays the same. */
export function Heading({ level = 1, className, ...props }) {
  const Tag = `h${level}`;
  return <Tag {...props} className={cx("m-0 text-title font-semibold", className)} />;
}

/** Section title (panels, groups). `level` picks the element (h2 by default). */
export function Subheading({ level = 2, className, ...props }) {
  const Tag = `h${level}`;
  return <Tag {...props} className={cx("m-0 text-body font-semibold", className)} />;
}

/**
 * Technical text: numbers, ids, paths, hosts, versions, timestamps, codes, log lines, tickers. Always mono, always
 * left-to-right and isolated (even inside a right-to-left sentence), always tabular. Prose is never mono.
 */
export function Mono({ className, ...props }) {
  return <span dir="ltr" {...props} className={cx("font-mono tabular-nums [unicode-bidi:isolate]", className)} />;
}

/**
 * A long and a short form of the same text, chosen by the width of the nearest `@container`: `full` from 32rem up, `short` below it.
 * Only one is displayed, so assistive technology reads one. Both come from the catalog as separate keys: an abbreviation does not
 * translate by cutting a word. For names whose prefix a group row already shows, `short` drops the prefix.
 */
export function Compact({ full, short, className, ...props }) {
  return (
    <span {...props} className={className}>
      <span className="hidden @lg:inline">{full}</span>
      <span className="@lg:hidden">{short}</span>
    </span>
  );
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
export function Chip({ tone = "neutral", mono = false, glow, className, children, ...props }) {
  return (
    <span
      data-tone={tone}
      data-glow={glow || undefined}
      {...props}
      className={cx(
        "inline-flex h-5 items-center justify-center rounded-full px-2 text-meta leading-none font-semibold whitespace-nowrap [text-box:trim-both_cap_alphabetic]",
        mono && "font-mono tabular-nums",
        chipTones[tone] ?? chipTones.neutral,
        // On a row tinted by its verdict a second tint drops under 4.5:1, so the chip sits on the surface there.
        "in-[tr[data-tone]]:bg-surface",
        className,
      )}
    >
      {/* One flex item: without it each run of a rich message is its own item and the spaces between them collapse. */}
      <span>{children}</span>
    </span>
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
 * `children` goes below (a Meter, for example). `empty` is a tile with no value yet: `value` is the word (`value.none`), not mono and
 * not heavy, and `children` says what to do next, so the tile keeps its place and leads somewhere.
 */
export function Stat({ label, value, unit, delta, tone, stale = false, loading = false, empty = false, glow, className, children, ...props }) {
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
        {empty ? (
          <span className="text-title leading-none text-muted">{value}</span>
        ) : (
          <Mono className={cx("text-title leading-none font-semibold", loading ? "wave-text" : valueTone)}>{value}</Mono>
        )}
        {unit && <Mono className="text-small text-muted">{unit}</Mono>}
      </span>
      {delta && <span className="text-small">{delta}</span>}
      {empty ? <span className="text-small text-muted">{children}</span> : children}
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
 * Table. `columns`: [{ key, label, numeric?, mono?, short?, secondary?, sortHref?, onSort? }]. Cell values arrive already formatted for
 * the locale. Text aligns to the start; numeric columns to the end, in mono. A column marked `mono` holds technical text (ids, hosts,
 * hashes); mono cells never wrap (a host broken at its hyphens misreads). Cells keep the document direction (so the columns line up with
 * their headers in right-to-left); a mono value is wrapped in `Mono`, which isolates it left-to-right, and a text value in `bdi`,
 * which lets data pick its own direction. The table scrolls sideways inside its own container, never the page.
 *
 * What helps a decision, all optional:
 * - `caption`: says in words how the table is ordered or scoped (native `<caption>`).
 * - `sort` { key, direction: "ascending" | "descending" } with `sortHref` on a column: its header is a link (the server sorts, so it works
 *   without script), `aria-sort` states the order and an arrow shows it. `onSort` lets script sort in place; it runs on the same link.
 * - `rowProps(row)`: attributes for the row. `data-tone` tints it with its verdict (one tone per row); `data-dimmed` marks one left out of a what-if.
 * - `groups` instead of `rows`: [{ id, label, count, summary, toggleLabel, rows }]. Each is a <tbody> whose header row names the group, counts
 *   it and shows its rollup, so the table can be read closed. A real checkbox collapses it (`.table-group` in tokens.css), so no script.
 * - `secondary` on a column hides it below 32rem of the table's own width; `short` is its shorter header there (see `Compact`).
 */
export function Table({ columns, rows, groups, rowKey = "id", compact = false, caption, sort, rowProps, className, ...props }) {
  const pad = compact ? "px-2 py-1" : "px-3 py-1.5";
  const narrow = columns.some((c) => c.secondary || c.short);
  const cell = (c, v) => {
    if (typeof v !== "string" && typeof v !== "number") return v;
    return c.mono || c.numeric ? <Mono>{v}</Mono> : <bdi>{v}</bdi>;
  };
  const head = (c) => {
    const label = c.short ? <Compact full={c.label} short={c.short} /> : c.label;
    if (c.sortHref == null) return label;
    const active = sort?.key === c.key;
    return (
      <Link
        href={c.sortHref}
        onClick={c.onSort && ((e) => { e.preventDefault(); c.onSort(); })}
        className={cx("relative inline-flex items-center gap-1 rounded-sm underline-offset-2 hover:text-fg hover:underline", active && "text-fg")}
      >
        <TouchTarget />
        {label}
        {active && <Icon name={sort.direction === "ascending" ? "arrowUp" : "arrowDown"} size={10} />}
      </Link>
    );
  };
  const hide = (c) => c.secondary && "hidden @lg:table-cell";
  const row = (r) => (
    <tr key={r[rowKey]} {...rowProps?.(r)} className="border-t border-border">
      {columns.map((c) => (
        <td key={c.key} className={cx(pad, c.numeric ? "text-end" : "text-start", (c.mono || c.numeric) && "font-mono text-small whitespace-nowrap tabular-nums", hide(c))}>
          {cell(c, r[c.key])}
        </td>
      ))}
    </tr>
  );
  return (
    <div {...props} className={cx("overflow-x-auto", narrow && "@container", className)}>
      <table className="w-full border-collapse">
        {caption && <caption className="px-3 py-1 text-start text-small text-muted">{caption}</caption>}
        <thead>
          <tr className="bg-surface-2 text-meta font-semibold text-muted">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                aria-sort={sort?.key === c.key ? sort.direction : undefined}
                className={cx(pad, c.numeric ? "text-end" : "text-start", hide(c))}
              >
                {head(c)}
              </th>
            ))}
          </tr>
        </thead>
        {groups ? (
          groups.map((g) => (
            <tbody key={g.id} className="table-group">
              <tr data-tone="neutral" className="table-group__row border-t border-border">
                <th colSpan={columns.length} scope="rowgroup" className={pad}>
                  <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <label className="table-group__toggle">
                        <input type="checkbox" defaultChecked aria-label={g.toggleLabel} />
                        <Icon name="chevronDown" size={16} />
                        <bdi>{g.label}</bdi>
                      </label>
                      {g.count != null && <Chip mono>{g.count}</Chip>}
                    </span>
                    {g.summary}
                  </span>
                </th>
              </tr>
              {g.rows.map(row)}
            </tbody>
          ))
        ) : (
          <tbody>{rows.map(row)}</tbody>
        )}
      </table>
    </div>
  );
}

/**
 * A dot before a name, carrying a row's verdict. `label` is the verdict in words for assistive technology: color is never alone, so on a
 * narrow table, where the action column is hidden, the word also stays visible beside the name.
 */
export function Dot({ tone = "neutral", label, className, ...props }) {
  return (
    <span data-tone={tone} {...props} className={cx("inline-block size-2 shrink-0 rounded-full", meterFills[tone] ?? meterFills.neutral, className)}>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ Trends and charts */

/**
 * A sparkline: a 2px line and a 10% wash, 56x28, newest at the inline-end edge. Decorative (`aria-hidden`): it always sits beside the
 * value it trends, so the number is the data and the shape a hint. Plain SVG, so the server can draw it. `tone` is one of `TONES`.
 */
export function Spark({ values, tone = "neutral", className, ...props }) {
  const { line, area } = sparkPaths(values);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-tone={tone} {...props} className={cx("spark", className)}>
      <path className="spark__area" d={area} />
      <path className="spark__line" d={line} />
    </svg>
  );
}

/**
 * A sparkline with its signed change, for a table cell. One tone colors both, so they cannot disagree. `good` says which way is good:
 * `up` (default), `down` (cost, latency, errors) or `none` (a change that is neither).
 */
export function Trend({ values, good = "up", className, ...props }) {
  const { t, format } = useI18n();
  const { change, direction } = trendOf(values);
  const tone = direction === "flat" || good === "none" ? "neutral" : direction === good ? "success" : "danger";
  return (
    <span {...props} className={cx("inline-flex items-center gap-2", className)}>
      <Spark values={values} tone={tone} />
      <Delta direction={direction} tone={tone} label={t(`delta.${direction}`)}>{format.signedPercent(change, 1)}</Delta>
    </span>
  );
}

/** Names the series of a chart with a short line in the series color. The text stays in text tokens; the mark carries the identity. */
export function SeriesKey({ series, className, ...props }) {
  return (
    <ul {...props} className={cx("m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-small text-muted", className)}>
      {series.map((s) => (
        <li key={s.id} data-series={s.color} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="series-key" data-dashed={s.dashed || undefined} />
          <bdi>{s.label}</bdi>
        </li>
      ))}
    </ul>
  );
}

const PLOT_HEIGHT = 160;

/**
 * A line chart that is plain HTML and SVG: the server can render all of it, so it needs no work area and no script. Script adds only the
 * crosshair and the tooltip, on pointer and on keyboard (focus the plot, then arrow keys, Home, End, Esc).
 * - `x`: the positions, in time order and evenly spaced. `formatX` turns one into mono text.
 * - `series`: [{ id, label, values, color, dashed? }]. `color` stays with the entity, whatever the filter: a number from 1 to 6, or a state
 *   tone only when the series itself means good or bad. `values` holds `null` for a gap, and the line breaks there. `dashed` is a projection.
 * - `formatValue`: formats axis values, end labels and the tooltip. `zero` keeps zero on the single value axis (there is never a second one).
 * - `children` is the caption: what a point means and when it was taken.
 * - `tableLabel` names the table twin in a native `details`: every value is reachable without hovering, also with script off.
 * The time axis mirrors in right-to-left locales: the marks flip through CSS and every label is laid out in HTML, so text is never flipped.
 */
export function Chart({ label, x, series, formatX = String, formatValue, xLabel, tableLabel, zero = true, ticks: tickCount = 4, className, children, ...props }) {
  const { t, format } = useI18n();
  const [active, setActive] = useState(null);
  const fmt = formatValue ?? format.number;
  const { min, max, ticks } = chartScale(series, { zero, count: tickCount });
  const drawn = series.map((s) => ({ ...s, points: pointsOf(s.values, min, max), end: lastPoint(pointsOf(s.values, min, max)) }));
  const base = yAt(Math.max(min, 0), min, max);
  const atEdge = drawn.filter((s) => s.end?.index === x.length - 1);
  const showEndLabels = series.length <= 4 && !labelsCollide(atEdge.map((s) => s.end.y), PLOT_HEIGHT);
  const axisWidth = ticks.map((v) => fmt(v)).sort((a, b) => b.length - a.length)[0];
  const endWidth = showEndLabels && atEdge.length ? atEdge.map((s) => fmt(s.values[s.end.index])).sort((a, b) => b.length - a.length)[0] : null;
  const shown = active == null ? null : xAt(active, x.length);

  const fromPointer = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    setActive(nearestIndex((rtl ? box.right - e.clientX : e.clientX - box.left) / box.width, x.length));
  };
  const onKeyDown = (e) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    if (step) setActive((i) => Math.max(0, Math.min(x.length - 1, (i ?? x.length - 1) + step)));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(x.length - 1);
    else if (e.key === "Escape") setActive(null);
    else return;
    e.preventDefault();
  };

  return (
    <figure {...props} className={cx("m-0 grid min-w-0 gap-2", className)}>
      {series.length > 1 && <SeriesKey series={series} />}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2">
        <div aria-hidden="true" className="relative" style={{ blockSize: PLOT_HEIGHT }}>
          <Mono className="invisible block text-meta">{axisWidth}</Mono>
          {ticks.map((v) => (
            <Mono key={v} className="absolute end-0 -translate-y-1/2 text-meta leading-none text-muted" style={{ insetBlockStart: `${yAt(v, min, max)}%` }}>
              {fmt(v)}
            </Mono>
          ))}
        </div>
        <div
          role="group"
          aria-label={label}
          tabIndex={0}
          onPointerMove={fromPointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          className={cx("relative touch-pan-y rounded-sm", focusRing)}
          style={{ blockSize: PLOT_HEIGHT }}
        >
          <svg className="chart__marks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {ticks.map((v) => (
              <line key={v} className="chart__grid" x1="0" x2="100" y1={yAt(v, min, max)} y2={yAt(v, min, max)} />
            ))}
            {drawn.length === 1 && <path className="chart__area" data-series={drawn[0].color} d={areaPath(drawn[0].points, base)} />}
            {drawn.map((s) => (
              <path key={s.id} className="chart__line" data-series={s.color} data-dashed={s.dashed || undefined} d={linePath(s.points)} />
            ))}
          </svg>
          {drawn.map(
            (s) =>
              s.end && (
                <span
                  key={s.id}
                  aria-hidden="true"
                  className="chart__dot"
                  data-series={s.color}
                  style={{ insetInlineStart: `${s.end.x}%`, insetBlockStart: `${s.end.y}%` }}
                />
              ),
          )}
          {shown != null && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-border-strong" style={{ insetInlineStart: `${shown}%` }} />
              {/* One tooltip, every series. The value leads; the name follows. Past the middle it flips to stay inside the plot. */}
              <div
                role="status"
                className="pointer-events-none absolute top-1 z-10 grid gap-1 rounded-ctl border border-border-strong bg-surface px-2 py-1 text-meta whitespace-nowrap shadow-pop"
                style={shown > 55 ? { insetInlineEnd: `calc(${100 - shown}% + 8px)` } : { insetInlineStart: `calc(${shown}% + 8px)` }}
              >
                <Mono className="text-muted">{formatX(x[active])}</Mono>
                {series.map((s) => (
                  <span key={s.id} data-series={s.color} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="series-key" data-dashed={s.dashed || undefined} />
                    {s.values[active] == null ? <span className="text-muted">{t("value.none")}</span> : <Mono className="font-semibold">{fmt(s.values[active])}</Mono>}
                    <bdi className="text-muted">{s.label}</bdi>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        <div aria-hidden="true" className="relative" style={{ blockSize: PLOT_HEIGHT }}>
          {endWidth && <Mono className="invisible block text-meta">{endWidth}</Mono>}
          {endWidth &&
            atEdge.map((s) => (
              <Mono key={s.id} className="absolute start-0 -translate-y-1/2 text-meta leading-none font-semibold" style={{ insetBlockStart: `${s.end.y}%` }}>
                {fmt(s.values[s.end.index])}
              </Mono>
            ))}
        </div>
        <div />
        <div aria-hidden="true" className="relative mt-1 h-4">
          {xTickIndexes(x.length).map((i, n, all) => (
            <Mono
              key={i}
              className={cx(
                "absolute text-meta leading-none whitespace-nowrap text-muted",
                n > 0 && n < all.length - 1 && "-translate-x-1/2 rtl:translate-x-1/2",
                n === all.length - 1 && all.length > 1 && "end-0",
              )}
              style={n === all.length - 1 && all.length > 1 ? undefined : { insetInlineStart: `${xAt(i, x.length)}%` }}
            >
              {formatX(x[i])}
            </Mono>
          ))}
        </div>
        <div />
      </div>
      {children && <figcaption className="text-small text-muted">{children}</figcaption>}
      <details className="text-small">
        <summary className={cx("cursor-pointer rounded-sm text-muted hover:text-fg", focusRing)}>{tableLabel}</summary>
        <Table
          compact
          className="mt-2 max-h-64 overflow-y-auto rounded-ctl border border-border"
          columns={[{ key: "x", label: xLabel, mono: true }, ...series.map((s) => ({ key: s.id, label: s.label, numeric: true }))]}
          rows={x.map((v, i) => ({
            id: i,
            x: formatX(v),
            ...Object.fromEntries(series.map((s) => [s.id, s.values[i] == null ? t("value.none") : fmt(s.values[i])])),
          }))}
        />
      </details>
    </figure>
  );
}

/* ------------------------------------------------------------------ Trust in a number */

/**
 * A figure the app estimated, not measured: mono with a tilde, read aloud as "about". Never give an estimate more digits than it has.
 * `children` is the value, already formatted for the locale.
 */
export function Estimate({ className, children, ...props }) {
  const { t, rich } = useI18n();
  return (
    <span {...props} className={className}>
      <span aria-hidden="true">{rich("estimate.value", { value: children })}</span>
      <span className="sr-only">{t("estimate.spoken", { value: children })}</span>
    </span>
  );
}

/**
 * A short explanation behind a small button: a native popover, so it opens with no script, works on touch where a hover tooltip cannot,
 * and is not clipped by the panel it sits in. `label` names the button; `children` is the text, from the catalog.
 */
export function Help({ label, className, children, ...props }) {
  const id = useId();
  const anchor = `--help-${id.replace(/\W/g, "")}`;
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={label} {...props} className={cx("help-toggle", focusRing, className)} style={{ anchorName: anchor }}>
        <Icon name="help" size={10} />
      </button>
      <span id={id} popover="auto" role="note" className="help-pop" style={{ positionAnchor: anchor }}>
        {children}
      </span>
    </>
  );
}

/**
 * A count against a limit: "188 / 250". The chip takes its tone from `loadTone`, so it warns from 75% and turns critical from 90%,
 * and the numbers carry the state. Over the limit it also says by how much, in words.
 */
export function Counter({ used, max, className, ...props }) {
  const { rich } = useI18n();
  const over = used - max;
  return (
    <span {...props} className={cx("inline-flex flex-wrap items-center gap-2", className)}>
      <Chip mono tone={loadTone(used / max, "neutral")}>{rich("limit.used", { used, max })}</Chip>
      {over > 0 && <span className="text-small text-danger">{rich("limit.over", { count: over })}</span>}
    </span>
  );
}

/**
 * Generated text for the user to take away: mono, left-to-right, selected as a whole with one click, so it works without script. It does
 * not wrap: a long line scrolls inside it, so it is focusable for the keyboard.
 */
export function Output({ className, ...props }) {
  return <output tabIndex={0} {...props} className={cx("output", focusRing, className)} />;
}

/* ------------------------------------------------------------------ Fields */
// Catalyst-style composition, one element each, no dependency. Field gives its label, description, error and control linked ids
// through context (Catalyst gets this from Headless UI), so `for` and `aria-describedby` work in server-rendered HTML with no script.
// The parent spaces its children through `data-slot`: the sibling rules live once, in tokens.css, so plain HTML gets them too.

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
  return <div data-slot="field-group" {...props} className={className} />;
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

/**
 * A native range inside a Field, with an optional tick at the recommended value (`marker`, in the same units as `value`). It works in a
 * form without script. Show the current value beside it in an `output`, in mono: a slider alone cannot be read exactly.
 */
export function Slider({ marker, className, ...props }) {
  const { min = 0, max = 100 } = props;
  const at = marker == null ? null : (Number(marker) - Number(min)) / (Number(max) - Number(min));
  return (
    <span data-slot="slider" className={cx("slider", className)}>
      <input type="range" {...useFieldControl(props)} />
      {at != null && <span aria-hidden="true" className="slider__marker" style={{ "--at": at }} />}
    </span>
  );
}

/** On or off, applied at once with script and with the form's button without it: a native checkbox with `role="switch"`. It needs a name. */
export function Switch({ className, ...props }) {
  return <input type="checkbox" role="switch" data-slot="switch" {...useFieldControl(props)} className={cx("switch", className)} />;
}

/**
 * A native file input, so choosing and dropping a file both work without script; the whole box is the input. Dotted at rest (it has no
 * fill of its own), solid on hover and focus, solid success once `loaded`. `children` is the status row: the loaded file, or where an
 * automatic value came from. The browser writes "No file chosen" in its own language.
 */
export function Upload({ loaded = false, className, children, ...props }) {
  return (
    <div data-slot="upload" data-loaded={loaded || undefined} className={cx("upload", className)}>
      <input type="file" {...useFieldControl(props)} />
      {children && <div className="upload__status">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Navigation */

/** The views of a tool, as links in a top band: each view has its own address. Pass `Tab` children. It scrolls inside itself, never the page. */
export function Tabs({ label, className, ...props }) {
  return <nav aria-label={label} {...props} className={cx("tabs", className)} />;
}

export function Tab({ current = false, className, children, ...props }) {
  return (
    <Link aria-current={current ? "page" : undefined} {...props} className={cx("tab", className)}>
      <TouchTarget />
      {children}
    </Link>
  );
}

/**
 * A small set of exclusive views, as links that look like `Segmented`: a time range, for one. `options`: [[value, label, href]].
 * The links work without script; `onSelect` lets script apply the choice in place. Place it above everything it scopes.
 */
export function SegmentedLinks({ label, value, options, onSelect, className, ...props }) {
  return (
    <nav aria-label={label} {...props} className={cx("inline-flex h-(--control-h) min-w-0 rounded-ctl border border-border bg-surface-2 p-0.5", className)}>
      {options.map(([val, text, href]) => (
        <Link
          key={val}
          href={href}
          aria-current={value === val ? "true" : undefined}
          onClick={onSelect && ((e) => { e.preventDefault(); onSelect(val); })}
          className="relative flex items-center rounded-sm px-3 leading-none text-muted no-underline transition-colors hover:text-fg aria-[current=true]:bg-surface aria-[current=true]:text-fg aria-[current=true]:ring-1 aria-[current=true]:ring-border"
        >
          <TouchTarget />
          {text}
        </Link>
      ))}
    </nav>
  );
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
  const enhanced = useEnhanced();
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
