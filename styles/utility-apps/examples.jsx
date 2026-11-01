// Reference examples for the "sleek utility" style: React + Tailwind v4, using the tokens in ../tokens.css.
// They are the building blocks of the scenarios in ./scenarios.jsx. Copy and adapt; do not import into an app.
// Rules every example follows: text comes from the message catalog through the wrapper in ../i18n, never inline; only logical
// utilities (ps-, pe-, border-s-, text-start, text-end...) so the layout mirrors in right-to-left locales; technical text is mono.
import { Brand, Chip, Icon, Table, focus } from "../common/examples.jsx";
import { useI18n } from "../i18n/react.jsx";

/** Buttons. Primary: the region's main action (one per region). Secondary: the rest. Small: row action. Light padding, 4px radius. */
export function Button({ variant = "secondary", loading = false, glow, className = "", ...props }) {
  const base = `inline-flex items-center justify-center gap-2 rounded-ctl text-body cursor-pointer transition-colors
    disabled:opacity-55 disabled:cursor-default ${focus}`;
  const variants = {
    primary: "bg-accent text-accent-fg font-semibold px-3 py-1 hover:enabled:bg-accent-hover",
    secondary: "border border-border bg-surface-2 px-3 py-1 hover:enabled:border-border-strong",
    danger: "bg-danger text-surface font-semibold px-3 py-1 hover:enabled:opacity-90",
    small: "border border-border bg-surface-2 text-meta px-2 py-0.5 hover:enabled:border-border-strong",
    link: "text-accent px-0 underline underline-offset-2 hover:enabled:no-underline",
  };
  // `loading` waves the border while the request runs; the caller also disables the button and changes its label. `glow` is the optional halo.
  return <button type="button" data-glow={glow} aria-busy={loading || undefined} className={`${base} ${variants[variant]} ${loading ? "wave-border" : ""} ${className}`} {...props} />;
}

// The state edge sits on the inline-start side, so it follows the reading direction.
export const rails = {
  accent: "border-s-accent",
  success: "border-s-success",
  warning: "border-s-warning",
  danger: "border-s-danger",
};

/** Non-error notice: 3px rail on the inline-start edge, surface background. A card's state uses the same rail. */
export function Notice({ tone = "warning", children }) {
  return (
    <p className={`m-0 border-s-[3px] bg-surface px-3 py-2 ${rails[tone]}`} role="status">
      {children}
    </p>
  );
}

/**
 * Error: persistent, with an explicit close and a recovery path. Never disappears on its own and is never a toast.
 * Closing only dismisses the message; the caller keeps the data and decides whether to offer `onRetry`.
 */
export function ErrorBlock({ title, children, detail, onRetry, onClose }) {
  const { t } = useI18n();
  return (
    <section role="alert" className="grid gap-2 rounded-ctl border border-danger border-s-4 bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-body text-danger">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("action.closeError")}
          className={`grid size-8 place-items-center rounded-ctl text-muted hover:bg-surface-2 hover:text-fg ${focus}`}
        >
          <Icon name="close" size={16} />
        </button>
      </div>
      <p className="m-0">{children}</p>
      {detail && <code dir="ltr" className="font-mono text-small text-muted">{detail}</code>}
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
export function Connection({ state }) {
  const { t } = useI18n();
  const dot = {
    live: "[--pulse:var(--success)] [--pulse-duration:2.4s]",
    connecting: "[--pulse:var(--text-muted)] [--pulse-duration:1.2s]",
    reconnecting: "[--pulse:var(--danger)] [--pulse-duration:0.9s]",
  }[state];
  return (
    <span className="inline-flex h-5 items-center gap-2 text-meta leading-none text-muted">
      <span aria-hidden className={`pulse-dot ${dot}`} />
      <span className={state === "connecting" ? "wave-text" : ""}>{t(`conn.${state}`)}</span>
    </span>
  );
}

/**
 * Data card with a state edge, compact header and a table. Columns and rows are as in `Table` (common/examples.jsx);
 * cell values arrive already formatted. The table scrolls inside its own card.
 */
export function DataCard({ title, state, tone = "success", columns, rows }) {
  return (
    <article className={`animate-enter overflow-hidden rounded-ctl border border-border border-s-[3px] bg-surface ${rails[tone]}`}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border bg-surface-2 px-3 py-1.5">
        <h2 className="min-w-0 truncate text-body font-semibold">{title}</h2>
        <Chip tone={tone}>{state}</Chip>
      </header>
      <Table columns={columns} rows={rows} compact />
    </article>
  );
}

/** Side-list item: the selected one carries an accent rail on the inline-start edge, without changing size. */
export function NavItem({ current, name, meta, onClick }) {
  return (
    <button
      type="button"
      aria-current={current ? "true" : undefined}
      onClick={onClick}
      className={`grid w-full gap-0.5 rounded-ctl border-s-[3px] border-s-transparent ps-[9px] pe-3 py-1.5 text-start hover:bg-surface-2
        aria-[current=true]:border-s-accent aria-[current=true]:bg-surface-2 ${focus}`}
    >
      <span className="font-semibold">{name}</span>
      <span className="text-meta text-muted">{meta}</span>
    </button>
  );
}

/** Empty state: says what is missing and what the user can do; it is not the same text as a failure. */
export function Empty({ children }) {
  return <p className="m-0 text-muted">{children}</p>;
}

/**
 * The frame of a utility screen: a header band and a status footer on `surface`, the content on `bg` with its own scroll.
 * The header casts a hard edge shadow (`shadow-edge`) so it reads as a layer over the content, never blending into it.
 * `brand` is the tool's name for the wordmark (hazylua://name), at the start of the header as the link home; the screen's title
 * follows it as the page heading, after a divider.
 */
export function AppShell({ brand, title, actions, status, children }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(0,1fr)_auto] bg-bg text-fg">
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2 shadow-edge">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Brand name={brand} href="/" className="text-title" />
          <span aria-hidden className="h-4 w-px bg-border-strong" />
          <h1 className="text-body font-semibold">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </header>
      <main className="grid auto-rows-max content-start gap-4 overflow-y-auto p-3 lg:p-6">{children}</main>
      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface px-4 py-1 text-meta text-muted">{status}</footer>
    </div>
  );
}
