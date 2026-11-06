// Thin React wrappers over components.css. Copy them into an app; tokens.css and components.css are shared, pinned by version tag.
// One element per component, own props pulled out, the rest spread, the caller's `className` last. Variant, size and tone become
// attributes, and the look lives in the CSS. Text comes from the catalog through ../i18n; hover and focus stay native, so no state
// library is needed. This is the recorded deviation from Catalyst, whose structure these wrappers follow.
import { Children, createContext, isValidElement, useContext, useEffect, useId, useRef, useState } from "react";
import { locales, useI18n } from "../i18n/react.jsx";
import { areaPath, chartScale, labelsCollide, lastPoint, linePath, nearestIndex, pointsOf, sparkPaths, trendOf, xAt, xTickIndexes, yAt } from "../common/chart.js";
import { icons } from "../common/icons.js";
import { createStatusArea } from "../common/status-area.js";
import { LOAD_MARKS, TONES, loadTone } from "../common/tones.js";

export { LOAD_MARKS, TONES, loadTone };
export { DEFAULT_STATUS_ANIMATION, STATUS_ANIMATIONS } from "../common/status-area.js";

/* ------------------------------------------------------------------ Helpers */

/** Joins the truthy class names, with no dependency. */
export const cx = (...classes) => classes.filter(Boolean).join(" ");

/** The single routing seam: to use a router, swap the `<a>` here and nothing else changes. */
export function Link(props) {
  return <a {...props} />;
}

/** False in the server's HTML and on the first render, true once script runs, so the two renders match and hydration is clean. */
export function useEnhanced() {
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => setEnhanced(true), []);
  return enhanced;
}

/* ------------------------------------------------------------------ Text */

/** Page or dialog title. `level` picks the element; the look stays the same. */
export function Heading({ level = 1, className, ...props }) {
  const Tag = `h${level}`;
  return <Tag {...props} className={cx("heading", className)} />;
}

/** Screen and section title. */
export function Subheading({ level = 2, className, ...props }) {
  const Tag = `h${level}`;
  return <Tag {...props} className={cx("subheading", className)} />;
}

/** Technical text: mono, tabular, left-to-right and isolated. */
export function Mono({ className, ...props }) {
  return <span dir="ltr" {...props} className={cx("mono", className)} />;
}

/** A long and a short form of the same text, chosen by the nearest container's width. Both come from the catalog as separate keys. */
export function Compact({ full, short, ...props }) {
  return (
    <span {...props}>
      <span className="compact__full">{full}</span>
      <span className="compact__short">{short}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ Icon and wordmark */

const ICON_SIZES = [10, 16, 20];

/** Decorative by default; pass `title` (catalog text) when the icon stands alone. */
export function Icon({ name, size = 16, title, ...props }) {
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
    >
      {title && <title>{title}</title>}
      <path d={icon.d} />
    </svg>
  );
}

/** hazylua:// followed by the tool's name, which is data and is never translated. With `href` it is the link home. */
export function Brand({ name, className, ...props }) {
  const parts = (
    <>
      <span className="brand__hazy">hazy</span>
      <span className="brand__lua">lua</span>
      <span className="brand__proto">://</span>
      {name && <span className="brand__name">{name}</span>}
    </>
  );
  return props.href != null ? <Link {...props} className={cx("brand", className)}>{parts}</Link> : <span {...props} className={cx("brand", className)}>{parts}</span>;
}

/* ------------------------------------------------------------------ Actions */

/**
 * `variant`: primary, secondary (default), danger, ghost, link, icon (pass an `aria-label`). `size`: md (default) or sm. With `href` it
 * renders the one `Link`. `loading` waves the border and sets `aria-busy`; the caller also disables it and changes its label.
 */
export function Button({ variant = "secondary", size = "md", loading = false, glow, className, ...props }) {
  const shared = {
    "data-variant": variant === "secondary" ? undefined : variant,
    "data-size": size === "md" ? undefined : size,
    "data-glow": glow || undefined,
    "aria-busy": loading || undefined,
    className: cx("button", loading && "wave-border", className),
  };
  return props.href != null ? <Link {...shared} {...props} /> : <button type="button" {...shared} {...props} />;
}

/** Copies `text` and reports in its own label. Clipboard access needs script, so it is absent without it; `Output` selects with one click. */
export function CopyButton({ text, ...props }) {
  const { t } = useI18n();
  const enhanced = useEnhanced();
  const [state, setState] = useState("idle");
  useEffect(() => {
    if (state !== "copied") return undefined;
    const id = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(id);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <Button size="sm" onClick={copy} {...props} className={cx(!enhanced && "reserved", props.className)}>
      <span aria-live="polite" className="swap">
        {["idle", "copied", "failed"].map((form) => (
          <span key={form} data-current={form === state || undefined}>{t(`copy.${form}`)}</span>
        ))}
      </span>
    </Button>
  );
}

/* ------------------------------------------------------------------ Marks and status */

/** `pulse` is the live state's name (live, connecting, reconnecting). `label` is the word for assistive technology. */
export function Dot({ tone = "neutral", label, pulse, className, ...props }) {
  return (
    <span data-tone={tone} data-pulse={pulse || undefined} {...props} className={cx("dot", className)}>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

export function Chip({ tone = "neutral", mono = false, glow, className, children, ...props }) {
  return (
    <span data-tone={tone} data-mono={mono || undefined} data-glow={glow || undefined} {...props} className={cx("chip", className)}>
      {/* One flex item: without it each run of a rich message is its own item and the spaces between them collapse. */}
      <span>{children}</span>
    </span>
  );
}

/** `children` is already formatted for the locale. `tone` says good or bad, defaulting to up is good. */
export function Delta({ direction, tone, label, className, children, ...props }) {
  const kind = tone ?? { up: "success", down: "danger", flat: "neutral" }[direction];
  const icon = { up: "deltaUp", down: "deltaDown", flat: "deltaFlat" }[direction];
  return (
    <span dir="ltr" data-tone={kind} {...props} className={cx("delta", className)}>
      <Icon name={icon} size={10} />
      <span className="sr-only">{label}</span>
      {children}
    </span>
  );
}

export function Counter({ used, max, className, ...props }) {
  const { rich } = useI18n();
  const over = used - max;
  return (
    <span {...props} className={cx("counter", className)}>
      <Chip mono tone={loadTone(used / max, "neutral")}>{rich("limit.used", { used, max })}</Chip>
      {over > 0 && <span className="counter__over">{rich("limit.over", { count: over })}</span>}
    </span>
  );
}

const connectionTone = { live: "success", connecting: "neutral", reconnecting: "danger" };

/** A dot and a word for a live connection. `state` is an identifier, not display text. */
export function Connection({ state, className, ...props }) {
  const { t } = useI18n();
  return (
    <span {...props} className={cx("connection", className)}>
      <Dot tone={connectionTone[state]} pulse={state} aria-hidden="true" />
      <span className="swap">
        {Object.keys(connectionTone).map((form) => (
          <span key={form} data-current={form === state || undefined} className={form === "connecting" ? "wave-text" : undefined}>{t(`conn.${form}`)}</span>
        ))}
      </span>
    </span>
  );
}

/** Where polled numbers came from and how old they are. `failed` says these are the last good values; pair it with a failure Notice. */
export function Freshness({ source, at, now, failed = false, className, ...props }) {
  const { rich, format } = useI18n();
  const values = { source, age: format.ago(at, now) };
  return (
    <span data-failed={failed || undefined} {...props} className={cx("freshness", className)}>
      <span className="swap">
        <span data-current={!failed || undefined}>{rich("fresh.loaded", values)}</span>
        <span data-current={failed || undefined}>{rich("fresh.failed", values)}</span>
      </span>
    </span>
  );
}

/**
 * A message in a tone. With `failure` it is announced at once and stays until closed, with an optional `title` (`level` is its heading
 * level), technical `detail`, and "Try again" when `onRetry` gives a path. Closing only dismisses; the caller keeps the data.
 */
export function Notice({ tone, failure = false, title, level = 2, detail, onRetry, onClose, className, children, ...props }) {
  const { t } = useI18n();
  if (!failure) {
    return <p role="status" data-tone={tone ?? "warning"} {...props} className={cx("notice", className)}>{children}</p>;
  }
  const Title = `h${level}`;
  return (
    <section role="alert" data-tone="danger" data-failure="" {...props} className={cx("notice", className)}>
      <div className="notice__head">
        {title ? <Title className="notice__title">{title}</Title> : <p>{children}</p>}
        {onClose && (
          <Button variant="icon" onClick={onClose} aria-label={t("action.closeError")}>
            <Icon name="close" />
          </Button>
        )}
      </div>
      {title && <p>{children}</p>}
      {detail && <span dir="ltr" className="notice__detail">{detail}</span>}
      {onRetry && (
        <div className="notice__actions">
          <Button onClick={onRetry}>{t("action.retry")}</Button>
        </div>
      )}
    </section>
  );
}

const statusText = (runs) => runs.map((run) => run.text).join("");
const statusKey = (message) => (message ? JSON.stringify([message.runs, message.tone, message.time]) : null);

function StatusMessage({ message, closeLabel, closeAction, showClose }) {
  const button = (
    <Button type={closeAction ? "submit" : "button"} variant="icon" aria-label={closeLabel} className="status-area__close">
      <Icon name="close" />
    </Button>
  );
  return (
    <div data-tone={message.tone ?? "neutral"} className="status-area__message">
      <div tabIndex={0} className="status-area__text">
        {message.runs.map((run, i) =>
          run.bold ? <strong key={i}>{run.text}</strong> : run.mono ? <span key={i} dir="ltr" className="mono">{run.text}</span> : run.text,
        )}
      </div>
      {message.time && <time dir="ltr" dateTime={message.datetime} className="status-area__time">{message.time}</time>}
      {closeAction ? <form action={closeAction} method="post" className="status-area__form">{button}</form> : showClose && button}
    </div>
  );
}

/**
 * A small notice board: a reserved place that holds at most one message, which stays until it is replaced or wiped. `message` is
 * { runs, tone, time, datetime, animation }, or null to wipe; `runs` comes from `useI18n().runs(key, values)`, and `time` from `format.timestamp`.
 * `animation` is this area's own (`wipe` by default; see STATUS_ANIMATIONS), and a message's overrides it. `closeAction` is a form's address, so
 * closing works without script; without one the close button appears only with script. React draws the first message, for the server, and
 * common/status-area.js takes it from there.
 */
export function StatusArea({ message = null, animation, closeAction, onClose, className, ...props }) {
  const { t, locale } = useI18n();
  const enhanced = useEnhanced();
  const root = useRef(null);
  const area = useRef(null);
  const [first] = useState(message);
  const shown = useRef({ key: statusKey(message), locale });
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    area.current = createStatusArea(root.current, { onClose: () => close.current?.() });
    return () => area.current.destroy();
  }, []);
  useEffect(() => {
    const key = statusKey(message);
    if (key === shown.current.key && locale === shown.current.locale) return;
    // A change of language is the same message: it is relabeled at once, with no arrival.
    const relabeled = locale !== shown.current.locale;
    shown.current = { key, locale };
    if (!message) area.current.wipe();
    else area.current.post({ ...message, closeLabel: t("status.close"), closeAction }, relabeled ? "cut" : message.animation);
  });

  return (
    <div ref={root} data-animation={animation} {...props} className={cx("status-area", className)}>
      <p role="status" aria-atomic="true" className="sr-only status-area__live" />
      <div className="status-area__slot">
        {first && <StatusMessage message={first} closeLabel={t("status.close")} closeAction={closeAction} showClose={enhanced} />}
      </div>
    </div>
  );
}

/**
 * Covers its children while they change or cannot be trusted, so nothing around them moves. `active` covers them and makes them unreachable.
 * The layer carries `notice` (a Notice), or else `label`, a word for what is happening.
 */
export function Veil({ active = false, label, notice, className, children, ...props }) {
  const content = useRef(null);
  useEffect(() => {
    content.current.inert = active;
  }, [active]);
  return (
    <div aria-busy={(active && !notice) || undefined} {...props} className={cx("veil", className)}>
      <div ref={content}>{children}</div>
      {active && <div className="veil__layer">{notice || <p role="status" className="veil__label wave-text">{label}</p>}</div>}
    </div>
  );
}

/** Says what is missing and what the user can do; it is not the same text as a failure. */
export function Empty({ className, ...props }) {
  return <p {...props} className={cx("empty", className)} />;
}

/* ------------------------------------------------------------------ Stat and Meter */

/**
 * One figure. `tone` colors a value that carries state; `stale` fades it; `loading` waves the value; `glow` is a tone. `children` goes
 * below (a Meter, say). `empty` keeps the tile's place: `value` is the word (`value.none`) and `children` says what to do next.
 */
export function Stat({ label, value, unit, delta, tone, stale = false, loading = false, empty = false, glow, className, children, ...props }) {
  return (
    <div data-glow={glow || undefined} data-stale={stale || undefined} aria-busy={loading || undefined} {...props} className={cx("stat", className)}>
      <span className="stat__label">{label}</span>
      <span className="stat__row">
        {empty ? (
          <span className="stat__value" data-empty="">{value}</span>
        ) : (
          <span dir="ltr" data-tone={tone && tone !== "neutral" ? tone : undefined} className={cx("stat__value", loading && "wave-text")}>{value}</span>
        )}
        {unit && <span dir="ltr" className="stat__unit">{unit}</span>}
      </span>
      {delta && <span className="stat__delta">{delta}</span>}
      {empty ? <span className="stat__note">{children}</span> : children}
    </div>
  );
}

/**
 * 8 tall, hatched fill, a cap on its leading edge, optional `marks` (fractions of max). With `caption` and `display` it draws its own row;
 * `display` is also what assistive technology reads. Without them it is the bare bar, for a table cell: pass `cell`, or use `CellBar`.
 */
export function Meter({ value, max = 1, label, tone = "accent", caption, display, marks = [], glow, cell = false, className, ...props }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div data-tone={tone} data-cell={cell || undefined} {...props} className={cx("meter", className)}>
      {(caption || display) && (
        <div className="meter__caption">
          <span>{caption}</span>
          <span dir="ltr" className="meter__number">{display}</span>
        </div>
      )}
      <div role="meter" aria-label={label ?? caption} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={display} className="meter__bar">
        <div data-glow={glow || undefined} className="meter__fill" style={{ inlineSize: `${pct}%` }}>
          <span aria-hidden="true" className="meter__cap" />
        </div>
        {marks.map((m) => (
          <span key={m} aria-hidden="true" className="meter__mark" style={{ insetInlineStart: `${m * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

/** A bare 64px Meter with its number beside it, for a table cell. `tone` defaults to the load tone. */
export function CellBar({ value, max = 1, label, tone, marks = LOAD_MARKS, children }) {
  return (
    <span className="cell-bar">
      <Meter cell value={value} max={max} label={label} tone={tone ?? loadTone(value / max)} marks={marks} />
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ Panel */

/**
 * Titled container. `flush` removes the body padding, for a table. `tone` adds a rail, and `status` (catalog text) a chip in that tone.
 * `loading` waves the border; `glow` is a tone; `enter` animates a card arriving in a stream.
 */
export function Panel({ title, actions, status, tone, flush = false, loading = false, glow, enter = false, level = 2, className, children, ...props }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      aria-busy={loading || undefined}
      data-tone={tone}
      data-glow={glow || undefined}
      {...props}
      className={cx("panel", loading && "wave-border", enter && "enter", className)}
    >
      <header className="panel__header">
        <Subheading level={level} id={titleId} className="panel__title" title={typeof title === "string" ? title : undefined}>{title}</Subheading>
        {(actions || status) && (
          <div className="panel__actions">
            {status && <Chip tone={tone}>{status}</Chip>}
            {actions}
          </div>
        )}
      </header>
      <div className="panel__body" data-flush={flush || undefined}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ Table */

/**
 * `columns`: [{ key, label, numeric?, mono?, short?, secondary?, width?, sortHref?, onSort? }]. Cell values arrive already formatted.
 * - `fixed` holds the columns still, for values that change while the table is on screen. `tight` is the tight cell padding. `caption` says in words how it is ordered.
 * - `sort` { key, direction } with `sortHref`: the header is a link, so the server can sort; `onSort` lets script sort in place.
 * - `rowProps(row)`: attributes for the row (`data-tone`, `data-dimmed`).
 * - `groups` instead of `rows`: [{ id, label, count, summary, toggleLabel, rows }]. A real checkbox collapses each, so no script.
 * - `secondary` hides a column under 512 of the table's own width; `short` is its shorter header there.
 */
export function Table({ columns, rows, groups, rowKey = "id", tight = false, fixed = false, caption, sort, rowProps, className, ...props }) {
  const narrow = columns.some((c) => c.secondary || c.short);
  const cell = (c, v) => {
    if (typeof v !== "string" && typeof v !== "number") return v;
    return c.mono || c.numeric ? <Mono>{v}</Mono> : <bdi>{v}</bdi>;
  };
  const head = (c) => {
    const label = c.short ? <Compact full={c.label} short={c.short} /> : c.label;
    if (c.sortHref == null) return label;
    return (
      <Link href={c.sortHref} onClick={c.onSort && ((e) => { e.preventDefault(); c.onSort(); })} className="table__sort">
        {label}
        {sort?.key === c.key && <Icon name={sort.direction === "ascending" ? "arrowUp" : "arrowDown"} size={10} />}
      </Link>
    );
  };
  const row = (r) => (
    <tr key={r[rowKey]} {...rowProps?.(r)}>
      {columns.map((c) => (
        <td key={c.key} data-numeric={c.numeric || undefined} data-mono={c.mono || undefined} data-secondary={c.secondary || undefined}>
          {cell(c, r[c.key])}
        </td>
      ))}
    </tr>
  );
  return (
    <div data-narrow={narrow || undefined} {...props} className={cx("table-wrap", className)}>
      <table data-fixed={fixed || undefined} style={fixed ? { "--table-cols": columns.length } : undefined} className="table" data-tight={tight || undefined}>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th style={c.width ? { width: c.width } : undefined} key={c.key} scope="col" aria-sort={sort?.key === c.key ? sort.direction : undefined} data-numeric={c.numeric || undefined} data-secondary={c.secondary || undefined}>
                {head(c)}
              </th>
            ))}
          </tr>
        </thead>
        {groups ? (
          groups.map((g) => (
            <tbody key={g.id} className="table-group">
              <tr data-tone="neutral" className="table-group__row">
                <th colSpan={columns.length} scope="rowgroup">
                  <span className="table-group__line">
                    <span className="table-group__name">
                      <label className="table-group__toggle">
                        <input type="checkbox" defaultChecked aria-label={g.toggleLabel} />
                        <Icon name="chevronDown" />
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

/* ------------------------------------------------------------------ Trends and charts */

/** Decorative: it always sits beside the number it trends. Plain SVG, so the server can draw it. */
export function Spark({ values, tone = "neutral", className, ...props }) {
  const { line, area } = sparkPaths(values);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-tone={tone} {...props} className={cx("spark", className)}>
      <path className="spark__area" d={area} />
      <path className="spark__line" d={line} />
    </svg>
  );
}

/** A Spark with its Delta, in one tone. `good` says which way is good: `up` (default), `down` or `none`. */
export function Trend({ values, good = "up", className, ...props }) {
  const { t, format } = useI18n();
  const { change, direction } = trendOf(values);
  const tone = direction === "flat" || good === "none" ? "neutral" : direction === good ? "success" : "danger";
  return (
    <span {...props} className={cx("trend", className)}>
      <Spark values={values} tone={tone} />
      <Delta direction={direction} tone={tone} label={t(`delta.${direction}`)}>{format.signedPercent(change, 1)}</Delta>
    </span>
  );
}

export function SeriesKey({ series, className, ...props }) {
  return (
    <ul {...props} className={cx("series-list", className)}>
      {series.map((s) => (
        <li key={s.id} data-series={s.color} className="series-list__item">
          <span aria-hidden="true" className="series-key" data-dashed={s.dashed || undefined} />
          <bdi>{s.label}</bdi>
        </li>
      ))}
    </ul>
  );
}

const PLOT_HEIGHT = 160;

/**
 * A line chart in plain HTML and SVG, so the server can render all of it. Script adds only the crosshair and tooltip, by pointer and keyboard.
 * `series`: [{ id, label, values, color, dashed? }]; `color` is 1 to 6, or a state tone when the series means good or bad; `null` in `values`
 * breaks the line. `zero` keeps zero on the axis. `children` is the caption. `tableLabel` names the table twin.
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
  const longest = (list) => list.sort((a, b) => b.length - a.length)[0];
  const axisWidth = longest(ticks.map((v) => fmt(v)));
  const endWidth = showEndLabels && atEdge.length ? longest(atEdge.map((s) => fmt(s.values[s.end.index]))) : null;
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
    <figure {...props} className={cx("chart", className)}>
      {series.length > 1 && <SeriesKey series={series} />}
      <div className="chart__frame">
        <div aria-hidden="true" className="chart__axis">
          <Mono className="chart__probe">{axisWidth}</Mono>
          {ticks.map((v) => (
            <Mono key={v} className="chart__tick" style={{ insetBlockStart: `${yAt(v, min, max)}%` }}>{fmt(v)}</Mono>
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
          className="chart__plot"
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
          {drawn.map((s) => s.end && <span key={s.id} aria-hidden="true" className="chart__dot" data-series={s.color} style={{ insetInlineStart: `${s.end.x}%`, insetBlockStart: `${s.end.y}%` }} />)}
          {shown != null && (
            <>
              <span aria-hidden="true" className="chart__cross" style={{ insetInlineStart: `${shown}%` }} />
              {/* One tooltip, every series. Past the middle it flips to stay inside the plot. */}
              <div role="status" className="chart__tip" style={shown > 55 ? { insetInlineEnd: `calc(${100 - shown}% + 8px)` } : { insetInlineStart: `calc(${shown}% + 8px)` }}>
                <Mono className="chart__muted">{formatX(x[active])}</Mono>
                {series.map((s) => (
                  <span key={s.id} data-series={s.color} className="chart__tip-row">
                    <span aria-hidden="true" className="series-key" data-dashed={s.dashed || undefined} />
                    {s.values[active] == null ? <span className="chart__muted">{t("value.none")}</span> : <Mono className="chart__strong">{fmt(s.values[active])}</Mono>}
                    <bdi className="chart__muted">{s.label}</bdi>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        <div aria-hidden="true" className="chart__axis">
          {endWidth && <Mono className="chart__probe">{endWidth}</Mono>}
          {endWidth && atEdge.map((s) => <Mono key={s.id} className="chart__end" style={{ insetBlockStart: `${s.end.y}%` }}>{fmt(s.values[s.end.index])}</Mono>)}
        </div>
        <div />
        <div aria-hidden="true" className="chart__xaxis">
          {xTickIndexes(x.length).map((i, n, all) => {
            const last = n === all.length - 1 && all.length > 1;
            return (
              <Mono key={i} className="chart__xtick" data-pos={last ? "last" : n > 0 ? "mid" : undefined} style={last ? undefined : { insetInlineStart: `${xAt(i, x.length)}%` }}>
                {formatX(x[i])}
              </Mono>
            );
          })}
        </div>
        <div />
      </div>
      {children && <figcaption className="chart__caption">{children}</figcaption>}
      <details className="chart__twin">
        <summary>{tableLabel}</summary>
        <Table
          tight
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

/** A figure the app estimated: mono with a tilde, read aloud as "about". `children` is already formatted. */
export function Estimate({ className, children, ...props }) {
  const { t, rich } = useI18n();
  return (
    <span {...props} className={className}>
      <span aria-hidden="true">{rich("estimate.value", { value: children })}</span>
      <span className="sr-only">{t("estimate.spoken", { value: children })}</span>
    </span>
  );
}

/** A short explanation in a native popover: it opens with no script, works on touch and is not clipped by its panel. `label` names the button. */
export function Help({ label, className, children, ...props }) {
  const id = useId();
  const anchor = `--help-${id.replace(/\W/g, "")}`;
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={label} {...props} className={cx("help-toggle", className)} style={{ anchorName: anchor }}>
        <Icon name="help" size={10} />
      </button>
      <span id={id} popover="auto" role="note" className="help-pop" style={{ positionAnchor: anchor }}>{children}</span>
    </>
  );
}

/** Generated text to take away, selected whole with one click, so it works without script. It scrolls inside itself, so it can take focus. */
export function Output({ className, ...props }) {
  return <output tabIndex={0} {...props} className={cx("output", className)} />;
}

/* ------------------------------------------------------------------ Fields */

const FieldContext = createContext(null);

export function Fieldset({ className, ...props }) {
  return <fieldset {...props} className={cx("fieldset", className)} />;
}

export function Legend({ className, ...props }) {
  return <legend data-slot="legend" {...props} className={cx("legend", className)} />;
}

export function FieldGroup(props) {
  return <div data-slot="field-group" {...props} />;
}

const isSlot = (children, type) => Children.toArray(children).some((c) => isValidElement(c) && c.type === type);

/** One field: Label, a control, and optionally Description and ErrorMessage, as direct children. They get linked ids through context, so `for` and `aria-describedby` work in server-rendered HTML. */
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
      <div data-disabled={disabled || undefined} {...props} className={cx("field", className)}>{children}</div>
    </FieldContext.Provider>
  );
}

export function Label({ className, ...props }) {
  const field = useContext(FieldContext);
  return <label data-slot="label" id={field?.labelId} htmlFor={field?.controlId} {...props} className={cx("label", className)} />;
}

export function Description({ className, ...props }) {
  const field = useContext(FieldContext);
  return <p data-slot="description" id={field?.descriptionId} {...props} className={cx("description", className)} />;
}

export function ErrorMessage({ className, ...props }) {
  const field = useContext(FieldContext);
  return <p data-slot="error" id={field?.errorId} {...props} className={cx("error", className)} />;
}

function useFieldControl(props) {
  const field = useContext(FieldContext);
  if (!field) return props;
  return { id: field.controlId, "aria-describedby": field.describedBy, "aria-invalid": field.invalid || undefined, disabled: field.disabled || undefined, ...props };
}

export function Input({ className, type = "text", ...props }) {
  return <input data-slot="control" type={type} {...useFieldControl(props)} className={cx("input", className)} />;
}

export function Select({ className, ...props }) {
  return <select data-slot="control" {...useFieldControl(props)} className={cx("input", className)} />;
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea data-slot="control" rows={rows} {...useFieldControl(props)} className={cx("input", className)} />;
}

/** A native range with an optional tick at the recommended value (`marker`). Show the exact value beside it in mono. */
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

/** A native checkbox with `role="switch"`. It needs a name. */
export function Switch({ className, ...props }) {
  return <input type="checkbox" role="switch" data-slot="switch" {...useFieldControl(props)} className={cx("switch", className)} />;
}

/** A native file input, so choosing and dropping both work without script. `children` is the status row. */
export function Upload({ loaded = false, className, children, ...props }) {
  return (
    <div data-slot="upload" data-loaded={loaded || undefined} className={cx("upload", className)}>
      <input type="file" {...useFieldControl(props)} />
      {children && <div className="upload__status">{children}</div>}
    </div>
  );
}

/**
 * Form choices: real radios, hidden only visually. Labels are already localized. `name` is the stable field name. With `langs`, each
 * label is a language name written in its own language.
 */
export function Segmented({ name, legend, value, options, onChange, langs = false, className, ...props }) {
  return (
    <fieldset {...props} className={cx("segmented", className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map(([val, label]) => (
        <label key={val} className="segmented__option">
          <input type="radio" name={name} value={val} checked={value === val} onChange={() => onChange?.(val)} />
          <span lang={langs ? val : undefined} dir={langs ? "auto" : undefined} className="segmented__text">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Link choices that look like `Segmented`, each with its own address: a time range, for one. `options`: [[value, label, href]]. */
export function SegmentedLinks({ label, value, options, onSelect, className, ...props }) {
  return (
    <nav aria-label={label} {...props} className={cx("segmented", className)}>
      {options.map(([val, text, href]) => (
        <Link
          key={val}
          href={href}
          aria-current={value === val ? "true" : undefined}
          onClick={onSelect && ((e) => { e.preventDefault(); onSelect(val); })}
          className="segmented__option"
        >
          <span className="segmented__text">{text}</span>
        </Link>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ Preferences */

/** Applies theme and mode to the root. A null theme leaves the attribute alone; "system" removes the mode and the browser decides. */
export function useThemeAttributes(theme, mode) {
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (mode === "system") delete document.documentElement.dataset.mode;
    else document.documentElement.dataset.mode = mode;
  }, [mode]);
}

/** Palettes the app offers (ids of themes/*.css). The picker is hidden until a second is added. */
const themes = ["neutral"];

/** The pseudo-locale is for testing layouts, never for users: listed only in development or with `showPseudo`. */
const PSEUDO_LOCALE = "en-XA";
const isDev = Boolean(import.meta.env?.DEV);

/**
 * Theme, mode and language. A form with the fields `theme`, `mode` and `locale`: without script Apply submits it and the server stores the
 * choice in a cookie. With script each change applies at once and the button is hidden.
 */
export function Preferences({ action, theme: initialTheme = "neutral", mode: initialMode = "system", showPseudo = isDev, className, ...props }) {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useState(initialTheme);
  const [mode, setMode] = useState(initialMode);
  useThemeAttributes(themes.length > 1 ? theme : null, mode);
  const languages = Object.entries(locales).filter(([id]) => showPseudo || id !== PSEUDO_LOCALE || id === locale);
  return (
    <form method="post" action={action} {...props} className={cx("preferences", className)}>
      {themes.length > 1 ? (
        <Segmented name="theme" legend={t("theme.label")} value={theme} onChange={setTheme} options={themes.map((id) => [id, t(`theme.${id}`)])} />
      ) : (
        <input type="hidden" name="theme" value={theme} />
      )}
      <Segmented name="mode" legend={t("mode.label")} value={mode} onChange={setMode} options={[["system", t("mode.system")], ["light", t("mode.light")], ["dark", t("mode.dark")]]} />
      <Segmented name="locale" legend={t("locale.label")} value={locale} onChange={setLocale} langs options={languages.map(([id, l]) => [id, l.name])} />
      <noscript><Button type="submit">{t("prefs.apply")}</Button></noscript>
    </form>
  );
}

/* ------------------------------------------------------------------ Navigation */

/** The views of a tool, as links, each with its own address. */
export function Tabs({ label, className, ...props }) {
  return <nav aria-label={label} {...props} className={cx("tabs", className)} />;
}

export function Tab({ current = false, className, ...props }) {
  return <Link aria-current={current ? "page" : undefined} {...props} className={cx("tab", className)} />;
}

/** Full width in a list. With `href` it is a link; otherwise a button. The selected one keeps its size. */
export function SideItem({ current = false, name, meta, className, ...props }) {
  const isLink = props.href != null;
  const Component = isLink ? Link : "button";
  return (
    <Component {...(isLink ? {} : { type: "button" })} aria-current={current ? (isLink ? "page" : "true") : undefined} {...props} className={cx("side-item", className)}>
      <span className="side-item__name">{name}</span>
      <span className="side-item__meta">{meta}</span>
    </Component>
  );
}

/* ------------------------------------------------------------------ Floating layers and release notes */

/** Opens the `Drawer` with this `id` through `popovertarget`, so it needs no script. Only for tools people return to. */
export function VersionChip({ version, drawer, className, ...props }) {
  const { t, rich } = useI18n();
  return (
    <button type="button" popoverTarget={drawer} aria-label={t("release.open", { version })} {...props} className={cx("version-chip", className)}>
      <Chip mono>{rich("version.label", { v: version })}</Chip>
    </button>
  );
}

/** Read beside the page, in a native popover: it opens, closes on Esc and closes on a click outside with no script. */
export function Drawer({ id, title, closeLabel, level = 2, className, children, ...props }) {
  return (
    <aside id={id} popover="auto" aria-label={typeof title === "string" ? title : undefined} {...props} className={cx("drawer", className)}>
      <header className="panel__header">
        <Subheading level={level}>{title}</Subheading>
        <Button variant="icon" popoverTarget={id} popoverTargetAction="hide" aria-label={closeLabel}>
          <Icon name="close" />
        </Button>
      </header>
      <div className="drawer__body">{children}</div>
    </aside>
  );
}

/** One release: mono version and date, then one line. Notes are data, so pass `lang`. */
export function Release({ version, date, focus, level = 3, className, children, ...props }) {
  const { rich, format } = useI18n();
  return (
    <article {...props} className={cx("release", className)}>
      <Subheading level={level} className="release__head">
        <Mono>{version}</Mono>
        <Mono className="release__date">{format.date(date)}</Mono>
      </Subheading>
      {focus && <p className="release__focus">{rich("release.focus", { focus })}</p>}
      {children && <div className="release__notes">{children}</div>}
    </article>
  );
}

/* ------------------------------------------------------------------ Workbench frame */

/**
 * Exactly the viewport tall, with header and footer bands on `surface` and the content on `bg` with its own scroll. `brand` is the tool's name;
 * the title is the page heading. `badge` follows the wordmark, `tabs` is the band's second row, and `band="dark"` keeps the header dark in
 * light mode too. The header is a size container, so `Compact` labels in it follow its width.
 */
export function Workbench({ brand, homeHref = "/", title, badge, tabs, band, actions, status, className, children, ...props }) {
  return (
    <div {...props} className={cx("workbench", className)}>
      <header data-mode={band || undefined} className="workbench__header">
        <div className="workbench__bar">
          <div className="workbench__identity">
            <Brand name={brand} href={homeHref} />
            {badge}
            <span aria-hidden="true" className="workbench__divider" />
            <Subheading level={1}>{title}</Subheading>
          </div>
          <div className="workbench__actions">{actions}</div>
        </div>
        {tabs}
      </header>
      <main className="workbench__main">{children}</main>
      <footer className="workbench__footer">{status}</footer>
    </div>
  );
}

/* ------------------------------------------------------------------ Conversation */

/**
 * The reading frame's header: a menu, the centered title under a small wordmark, and a new-item button. `tag` is a mono locale or context chip.
 * With `menu` the menu button is a native `<details>`, so it opens without script and holds what a phone cannot see in the aside.
 */
export function ReadingHeader({ brand, homeHref, title, tag, menu, onMenu, onNew, className, ...props }) {
  const { t } = useI18n();
  return (
    <header {...props} className={cx("reading-header", className)}>
      {menu ? (
        <details className="reading-header__menu">
          <summary aria-label={t("chat.menu")} className="button" data-variant="icon">
            <Icon name="menu" />
          </summary>
          <div className="reading-header__panel">{menu}</div>
        </details>
      ) : (
        <Button variant="icon" aria-label={t("chat.menu")} onClick={onMenu}>
          <Icon name="menu" />
        </Button>
      )}
      <div className="reading-header__center">
        <Brand name={brand} href={homeHref} />
        <h1 className="reading-header__title">
          {title}
          {tag && <Chip mono>{tag}</Chip>}
        </h1>
      </div>
      <Button variant="icon" aria-label={t("chat.new")} onClick={onNew}>
        <Icon name="newChat" />
      </Button>
    </header>
  );
}

export function UserMessage({ className, children, ...props }) {
  return (
    <div {...props} className={cx("message-user", className)}>
      <p dir="auto" className="message-user__bubble">{children}</p>
    </div>
  );
}

export function AssistantMessage({ className, ...props }) {
  return <div dir="auto" {...props} className={cx("message-assistant", className)} />;
}

/** A centered line about the conversation itself, between two hairlines. Technical values are `<m>` in the catalog. */
export function MetaMessage({ className, children, ...props }) {
  return (
    <p {...props} className={cx("message-meta", className)}>
      <span className="message-meta__text">{children}</span>
    </p>
  );
}

/** A running total, centered: a small tag with a glyph and text. */
export function RunningTotal({ className, children, ...props }) {
  return (
    <p {...props} className={cx("running-total", className)}>
      <Icon name="stack" />
      {children}
    </p>
  );
}

/** Labels and values joined by dotted leaders. `rows`: [[label, value]]. `total` is a last row at 600. Values arrive already formatted. */
export function Ledger({ rows, total, className, ...props }) {
  return (
    <dl {...props} className={cx("ledger", className)}>
      {rows.map(([k, v], i) => (
        <div key={i} className="ledger__row">
          <dt className="ledger__label">{k}</dt>
          <dd dir="auto" className="ledger__value">{v}</dd>
        </div>
      ))}
      {total && (
        <div className="ledger__row" data-total="">
          <dt className="ledger__label">{total[0]}</dt>
          <dd dir="auto" className="ledger__value">{total[1]}</dd>
        </div>
      )}
    </dl>
  );
}

/** Recurring information, once: a dotted card with a rail of one tone, a heading (`level`), a sentence, a ledger and an optional action. */
export function LedgerCard({ tone = "accent", level = 2, source, children, rows, total, action, className, ...props }) {
  const Tag = `h${level}`;
  return (
    <section data-tone={tone} {...props} className={cx("ledger-card enter", className)}>
      <div aria-hidden="true" className="ledger-card__rail" />
      <div className="ledger-card__body">
        <Tag className="ledger-card__title">{source}</Tag>
        <p className="ledger-card__note">{children}</p>
        <Ledger rows={rows} total={total} />
        {action && <div>{action}</div>}
      </div>
    </section>
  );
}

/**
 * The message field band. A real form with a named, required field, so it sends without script; `onSend` enhances it. The send button is the
 * field's end cap and is never disabled in the first render. `sending` blocks duplicates and keeps the text until sending succeeds.
 */
export function Composer({ action, method = "post", name = "message", placeholder, footnote, sending = false, onSend, className, ...props }) {
  const { t } = useI18n();
  const id = useId();
  const [text, setText] = useState("");
  return (
    <form
      action={action}
      method={method}
      aria-busy={sending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== "" && !sending) onSend?.(text, () => setText(""));
      }}
      {...props}
      className={cx("composer", className)}
    >
      <label htmlFor={id} className="sr-only">{t("composer.label")}</label>
      <div className="composer__field">
        <input id={id} name={name} required autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} dir="auto" className="composer__input" />
        <button type="submit" disabled={sending} aria-label={sending ? t("composer.sending") : t("composer.send")} className="composer__send">
          {sending ? <span aria-hidden="true" className="composer__spinner" /> : <Icon name="send" size={20} />}
        </button>
      </div>
      {footnote && <p className="composer__note">{footnote}</p>}
    </form>
  );
}
