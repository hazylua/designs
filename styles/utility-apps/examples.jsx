// Reference examples for the "sleek utility" style: React + Tailwind v4, using the tokens in ../tokens.css.
// They are the building blocks of the scenarios in ./scenarios.jsx. Copy and adapt; do not import into an app.
// Rules every example follows: text comes from the message catalog through the wrapper in ../i18n, never inline; only logical
// utilities (ps-, pe-, border-s-, text-start, text-end...) so the layout mirrors in right-to-left locales; technical text is mono.
// Component conventions (after Catalyst): every component takes `className`, appended last on its outermost element through `cx`,
// pulls out its own props and spreads the rest (`...props`). Hover and focus are native pseudo-classes, not script-set attributes,
// so everything works with scripting disabled; app state rides on `aria-*` attributes (`aria-current`, `aria-busy`).
import { Brand, Chip, Heading, Icon, Link, Mono, Table, TouchTarget, control, cx, focusRing, panelHeader } from "../common/examples.jsx";
import { useI18n } from "../i18n/react.jsx";

/*
 * Button colors are set per variant as CSS variables only; one shared structure reads them (as Catalyst does with --btn-bg).
 * --btn-bg/fg/border: rest; --btn-hover-*: pointer over an enabled button; --btn-current-*: aria-current="page" or "true"
 * (the selected item of a set, which must be visible without relying on color alone: it also turns semibold).
 */
const buttonVariants = {
  primary: `font-semibold
    [--btn-bg:var(--accent)] [--btn-fg:var(--accent-contrast)] [--btn-border:transparent]
    [--btn-hover-bg:var(--accent-hover)] [--btn-hover-fg:var(--accent-contrast)] [--btn-hover-border:transparent]
    [--btn-current-bg:var(--accent-hover)] [--btn-current-fg:var(--accent-contrast)] [--btn-current-border:var(--text)]`,
  secondary: `
    [--btn-bg:var(--surface-2)] [--btn-fg:var(--text)] [--btn-border:var(--border)]
    [--btn-hover-bg:var(--surface-2)] [--btn-hover-fg:var(--text)] [--btn-hover-border:var(--border-strong)]
    [--btn-current-bg:color-mix(in_srgb,var(--accent)_12%,var(--surface-2))] [--btn-current-fg:var(--text)] [--btn-current-border:var(--accent)]`,
  danger: `font-semibold
    [--btn-bg:var(--danger)] [--btn-fg:var(--surface)] [--btn-border:transparent]
    [--btn-hover-bg:color-mix(in_srgb,var(--danger)_88%,var(--text))] [--btn-hover-fg:var(--surface)] [--btn-hover-border:transparent]
    [--btn-current-bg:var(--danger)] [--btn-current-fg:var(--surface)] [--btn-current-border:var(--text)]`,
  ghost: `
    [--btn-bg:transparent] [--btn-fg:var(--text)] [--btn-border:transparent]
    [--btn-hover-bg:var(--surface-2)] [--btn-hover-fg:var(--text)] [--btn-hover-border:transparent]
    [--btn-current-bg:var(--surface-2)] [--btn-current-fg:var(--text)] [--btn-current-border:var(--accent)]`,
  // Always underlined, in every state: the underline is what says "link" (doctrines, Buttons). The current one thickens it.
  link: `underline underline-offset-2 aria-[current=page]:decoration-2 aria-[current=true]:decoration-2
    [--btn-bg:transparent] [--btn-fg:var(--accent)] [--btn-border:transparent]
    [--btn-hover-bg:transparent] [--btn-hover-fg:var(--accent-hover)] [--btn-hover-border:transparent]
    [--btn-current-bg:transparent] [--btn-current-fg:var(--text)] [--btn-current-border:transparent]`,
  icon: `
    [--btn-bg:transparent] [--btn-fg:var(--text-muted)] [--btn-border:transparent]
    [--btn-hover-bg:var(--surface-2)] [--btn-hover-fg:var(--text)] [--btn-hover-border:transparent]
    [--btn-current-bg:var(--surface-2)] [--btn-current-fg:var(--text)] [--btn-current-border:var(--accent)]`,
};

// Both sizes are --control-h (28px) tall at least, border included; `sm` (table row actions) is smaller text and tighter padding.
const buttonSizes = {
  sm: "gap-1.5 text-meta",
  md: "gap-2 text-body",
};
const buttonPadding = { sm: "px-2", md: "px-3" };

const buttonStructure = `relative isolate inline-flex items-center justify-center rounded-ctl border py-0.5 text-center
  bg-(--btn-bg) text-(color:--btn-fg) border-(color:--btn-border)
  hover:not-disabled:bg-(--btn-hover-bg) hover:not-disabled:text-(color:--btn-hover-fg) hover:not-disabled:border-(color:--btn-hover-border)
  aria-[current=page]:font-semibold aria-[current=page]:bg-(--btn-current-bg) aria-[current=page]:text-(color:--btn-current-fg) aria-[current=page]:border-(color:--btn-current-border)
  aria-[current=true]:font-semibold aria-[current=true]:bg-(--btn-current-bg) aria-[current=true]:text-(color:--btn-current-fg) aria-[current=true]:border-(color:--btn-current-border)`;

/**
 * Button. `variant`: primary (the region's main action, one per region), secondary (the rest, default), danger (destructive; confirm
 * first), ghost (quiet action in a band), link (navigation and light actions, always underlined), icon (square, at least 32px; pass
 * an `aria-label` from the catalog). `size`: md (default) or sm (row action in a table). Every variant carries a 1px border,
 * transparent when not seen, so all of them share the --control-h height; with a coarse pointer the hit area grows to 40px.
 * With `href` it renders a link (`<a>` through `Link`), so it works without script; otherwise a `<button type="button">`.
 * `loading` waves the border and sets `aria-busy`; the caller also disables the button and changes its label. `glow` is a tone
 * name (accent, success, warning, danger) for the optional halo.
 */
export function Button({ variant = "secondary", size = "md", loading = false, glow, className, children, ...props }) {
  const classes = cx(
    buttonStructure,
    control,
    focusRing,
    buttonVariants[variant],
    buttonSizes[size],
    variant === "icon" ? "min-h-8 min-w-8 px-1" : cx("min-h-(--control-h)", variant === "link" ? "px-0" : buttonPadding[size]),
    loading && "wave-border",
    className,
  );
  const shared = { "data-glow": glow || undefined, "aria-busy": loading || undefined, className: classes };
  const content = (
    <>
      <TouchTarget />
      {children}
    </>
  );
  // Catalyst's `'href' in props` switch, also requiring a value so a conditional `href={undefined}` stays a real button.
  return props.href != null ? (
    <Link {...shared} {...props}>
      {content}
    </Link>
  ) : (
    <button type="button" {...shared} {...props}>
      {content}
    </button>
  );
}

// The state edge sits on the inline-start side, so it follows the reading direction. Keys are the shared tone names (TONES).
export const rails = {
  neutral: "border-s-border-strong",
  accent: "border-s-accent",
  success: "border-s-success",
  warning: "border-s-warning",
  danger: "border-s-danger",
};

// A notice tints its box with its tone at 12%, so it reads on `bg` and nested inside a `surface` card alike.
const noticeTints = {
  neutral: "bg-surface-2",
  accent: "bg-accent/12",
  success: "bg-success/12",
  warning: "bg-warning/12",
  danger: "bg-danger/12",
};

/** Non-error notice: a 1px border, a --rail (3px) edge on the inline-start side in the tone color and a 12% tint. Text stays --text. */
export function Notice({ tone = "warning", className, ...props }) {
  return (
    <p
      role="status"
      className={cx("m-0 rounded-ctl border border-border border-s-(length:--rail) px-3 py-2 text-fg", rails[tone], noticeTints[tone], className)}
      {...props}
    />
  );
}

/**
 * Error: persistent, with an explicit close and a recovery path. Never disappears on its own and is never a toast.
 * Closing only dismisses the message; the caller keeps the data and decides whether to offer `onRetry`. `level` is the heading
 * level of its title (default 2) so it fits the outline of the page it lands in. `detail` is technical (an endpoint, a code).
 */
export function ErrorBlock({ title, level = 2, children, detail, onRetry, onClose, className, ...props }) {
  const { t } = useI18n();
  return (
    <section
      role="alert"
      className={cx("grid gap-2 rounded-ctl border border-danger border-s-(length:--rail-strong) bg-surface p-3", className)}
      {...props}
    >
      <div className="flex items-start justify-between gap-3">
        <Heading level={level} className="text-body font-semibold text-danger">
          {title}
        </Heading>
        {onClose && (
          <Button variant="icon" onClick={onClose} aria-label={t("action.closeError")}>
            <Icon name="close" size={16} />
          </Button>
        )}
      </div>
      <p className="m-0">{children}</p>
      {detail && <Mono className="text-small break-all text-muted">{detail}</Mono>}
      {onRetry && (
        <div className="flex gap-2">
          <Button onClick={onRetry}>{t("action.retry")}</Button>
        </div>
      )}
    </section>
  );
}

/**
 * Connection: a pulsing dot and a word, centered on one line. The dot is never the only signal. `state` is an identifier, not
 * display text. The halo pulses at a pace that matches the state: slow and calm when live, quicker while connecting (the word
 * waves too), quickest when reconnecting. Under reduced motion the pulse stops and the word still says the state.
 */
export function Connection({ state, className, ...props }) {
  const { t } = useI18n();
  const dot = {
    live: "[--pulse:var(--success)] [--pulse-duration:2.4s]",
    connecting: "[--pulse:var(--text-muted)] [--pulse-duration:1.2s]",
    reconnecting: "[--pulse:var(--danger)] [--pulse-duration:0.9s]",
  }[state];
  return (
    <span className={cx("inline-flex h-5 items-center gap-2 text-meta leading-none text-muted", className)} {...props}>
      <span aria-hidden className={cx("pulse-dot", dot)} />
      <span className={state === "connecting" ? "wave-text" : undefined}>{t(`conn.${state}`)}</span>
    </span>
  );
}

/**
 * Data card with a state edge, a compact header (the same `panelHeader` band as Panel, so both line up) and a table. `status` is
 * the display text of the state (from the catalog); `tone` colors both the rail and the chip. The title truncates to one line and
 * keeps its full text in a tooltip. Columns and rows are as in `Table` (common/examples.jsx); cell values arrive already
 * formatted. The table scrolls inside its own card.
 */
export function DataCard({ title, status, tone = "success", columns, rows, className, ...props }) {
  return (
    <article
      className={cx("animate-enter overflow-hidden rounded-ctl border border-border border-s-(length:--rail) bg-surface", rails[tone], className)}
      {...props}
    >
      <header className={panelHeader}>
        <h2 className="min-w-0 truncate text-body font-semibold" title={typeof title === "string" ? title : undefined}>
          {title}
        </h2>
        {status && <Chip tone={tone}>{status}</Chip>}
      </header>
      <Table columns={columns} rows={rows} compact />
    </article>
  );
}

/**
 * Side-list item: the selected one (`current`) carries an accent rail on the inline-start edge and the surface step, without
 * changing size. With `href` it is a link (aria-current="page"), so it works without script; otherwise a button.
 */
export function NavItem({ current = false, name, meta, className, ...props }) {
  const isLink = props.href != null;
  const Component = isLink ? Link : "button";
  return (
    <Component
      {...(isLink ? {} : { type: "button" })}
      aria-current={current ? (isLink ? "page" : "true") : undefined}
      className={cx(
        "relative grid w-full gap-0.5 rounded-ctl border-s-(length:--rail) border-s-transparent ps-2 pe-3 py-1.5 text-start pointer-coarse:min-h-10",
        "hover:bg-surface-2 aria-[current=page]:border-s-accent aria-[current=page]:bg-surface-2 aria-[current=true]:border-s-accent aria-[current=true]:bg-surface-2",
        control,
        focusRing,
        className,
      )}
      {...props}
    >
      <span className="font-semibold">{name}</span>
      <span className="text-meta text-muted">{meta}</span>
    </Component>
  );
}

/** Empty state: says what is missing and what the user can do; it is not the same text as a failure. */
export function Empty({ className, ...props }) {
  return <p className={cx("m-0 text-muted", className)} {...props} />;
}

/**
 * The frame of a utility screen: exactly the viewport tall (`h-dvh`), a header band and a status footer on `surface`, the content on
 * `bg` with its own scroll, so the bands never scroll away. The header casts a hard edge shadow down (`shadow-edge`) and the footer
 * one up (`shadow-edge-up`), so both read as layers over the content, never blending into it. `brand` is the tool's name for the
 * wordmark (hazylua://name), at the start of the header as the link to `homeHref`; the screen's title follows it as the page
 * heading (h1), after a divider.
 */
export function AppShell({ brand, homeHref = "/", title, actions, status, children, className, ...props }) {
  return (
    <div className={cx("grid h-dvh grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-bg text-fg", className)} {...props}>
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2 shadow-edge">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Brand name={brand} href={homeHref} className="text-title" />
          <span aria-hidden className="h-4 w-px bg-border-strong" />
          <Heading level={1} className="text-body font-semibold">
            {title}
          </Heading>
        </div>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </header>
      <main className="grid min-h-0 auto-rows-max content-start gap-4 overflow-y-auto p-3 lg:p-6">{children}</main>
      <footer className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface px-4 py-1 text-meta text-muted shadow-edge-up">
        {status}
      </footer>
    </div>
  );
}
