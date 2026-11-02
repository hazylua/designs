// Reference examples for the "sleek conversational" style: React + Tailwind v4, using the tokens in ../tokens.css.
// They are the building blocks of the scenario in ./scenarios.jsx. Copy and adapt; do not import into an app.
// Rules every example follows: text comes from the message catalog through the wrapper in ../i18n, never inline; only logical
// utilities (ps-, pe-, start-, end-...) so the layout mirrors in right-to-left locales; technical text is mono.
// Conventions (after Catalyst): every component accepts `className`, merged last on its outermost element with `cx`, and spreads
// the remaining props there. Hover and focus are native pseudo-classes (`hover:`, `focus-visible:`), never script-driven state.
// Surfaces: the conversation sits on `surface`; the header and the message field are bands on `bg` with a hard edge shadow,
// so they never blend into the page behind them. Every band and the conversation share one 16px side gutter (`px-4`).
import { useId, useState } from "react";
import { Brand, Chip, Icon, TouchTarget, cx, focusRing } from "../common/examples.jsx";
import { useI18n } from "../i18n/react.jsx";

/** Square 40px icon button of the header: muted glyph, quiet hover, the shared focus ring, a 40px+ target on touch. */
const iconButton = cx(
  "relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-ctl text-muted hover:bg-surface-2 hover:text-fg",
  focusRing,
);

/**
 * `brand` is the tool's name for the wordmark (hazylua://name), a small line above the conversation title, centered between the
 * two icon buttons; `homeHref` is where the wordmark links (the app's home). `tag` is the active locale code, a technical label
 * shown as a mono chip. Icon buttons are square, 40px and named by `t()`.
 * `menu` (optional) is the content of the start-side menu. With it, the menu button is a native `<details>` disclosure, so it
 * opens without script and holds what a phone cannot see in the sidebar (Preferences, for example). Without it, the button
 * calls `onMenu`.
 */
export function ChatHeader({ brand, homeHref, title, tag, menu, onMenu, onNew, className, ...props }) {
  const { t } = useI18n();
  return (
    <header
      {...props}
      className={cx("relative z-10 flex h-14 items-center justify-between gap-2 border-b border-border bg-bg px-4 shadow-edge", className)}
    >
      {menu ? (
        <details className="relative">
          <summary aria-label={t("chat.menu")} className={cx(iconButton, "list-none [&::-webkit-details-marker]:hidden")}>
            <TouchTarget />
            <Icon name="menu" size={16} />
          </summary>
          <div className="absolute top-full start-0 z-20 mt-1 grid w-max max-w-[calc(100vw-2rem)] gap-3 rounded-card border border-border bg-surface p-3 shadow-pop">
            {menu}
          </div>
        </details>
      ) : (
        <button type="button" aria-label={t("chat.menu")} onClick={onMenu} className={iconButton}>
          <TouchTarget />
          <Icon name="menu" size={16} />
        </button>
      )}
      <div className="grid min-w-0 justify-items-center gap-0.5">
        <Brand name={brand} href={homeHref} className="text-meta" />
        <h1 className="flex items-center gap-2 text-title leading-none">
          {title}
          {tag && <Chip mono>{tag}</Chip>}
        </h1>
      </div>
      <button type="button" aria-label={t("chat.new")} onClick={onNew} className={iconButton}>
        <TouchTarget />
        <Icon name="newChat" size={16} />
      </button>
    </header>
  );
}

/**
 * User message: bubble on the inline-end side (right in LTR, left in RTL), at most ~80% of the column.
 * The assistant's has no bubble. `dir="auto"` lets a message typed in another script set its own direction.
 */
export function UserMessage({ children, className, ...props }) {
  return (
    <div className={cx("flex justify-end", className)} {...props}>
      <p dir="auto" className="m-0 max-w-[80%] rounded-bubble bg-surface-2 px-3 py-2 text-prose">{children}</p>
    </div>
  );
}

export function AssistantMessage({ children, className, ...props }) {
  return (
    <div dir="auto" className={cx("text-prose [&_strong]:font-semibold", className)} {...props}>
      {children}
    </div>
  );
}

/**
 * Meta message: a centered, quiet line that says something about the conversation itself (model, tool call, branch, context),
 * between two hairlines. Technical values inside it are mono (`<m>` in the catalog message).
 */
export function MetaMessage({ children, className, ...props }) {
  return (
    <p
      className={cx(
        "m-0 flex items-center gap-3 text-meta text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border",
        className,
      )}
      {...props}
    >
      <span className="max-w-[85%] text-center">{children}</span>
    </p>
  );
}

/** State edges of the ledger card and rails of the notices, one per shared tone (literal class names so Tailwind finds them). */
const solid = { neutral: "bg-border-strong", accent: "bg-accent", success: "bg-success", warning: "bg-warning", danger: "bg-danger" };

/**
 * Dotted leader from a label to its value, drawn by the `dt` itself (`::after`), so the `dl` holds only `dt`/`dd` pairs in
 * their row `div`s. The label is prose (never mono); the leader fills the space up to the value.
 */
export const leader =
  "flex min-w-0 flex-1 items-end gap-2 after:mb-[0.3em] after:min-w-4 after:flex-1 after:border-b after:border-dotted after:border-border-strong after:content-['']";

/**
 * Ledger card: a state edge on top (one semantic color, clipped by the radius), header, sentence, and a ledger with dotted
 * leaders from each label to its value, like a receipt. The card has no fill of its own: it shares the background of what it sits
 * on, so it is delimited with a dotted border (a box the same color as its background never gets a solid hairline). Labels are
 * prose in muted text; values are mono (quantities) at the inline-end side, `dir="auto"` because a localized quantity can carry a
 * right-to-left unit word ("1,820 tokens" in Arabic); the total row is semibold. Values arrive already formatted for the locale.
 * `level` is the heading level of `source` in the page's outline (2 under the page's h1).
 */
export function LedgerCard({ tone = "accent", level = 2, source, children, rows, total, action, className, ...props }) {
  const Tag = `h${level}`;
  return (
    <section
      {...props}
      className={cx("animate-enter overflow-hidden rounded-card border border-dotted border-border-strong bg-transparent", className)}
    >
      <div aria-hidden className={cx("h-1", solid[tone])} />
      <div className="grid gap-3 p-3">
        <Tag className="m-0 text-prose font-semibold">{source}</Tag>
        <p className="m-0 text-small text-muted">{children}</p>
        <dl className="m-0 grid gap-1.5 border-t border-dashed border-border-strong pt-3 text-small">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-end gap-2">
              <dt className={cx(leader, "text-muted")}>{k}</dt>
              <dd dir="auto" className="m-0 font-mono font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
          <div className="flex items-end gap-2 pt-1 font-semibold">
            <dt className={leader}>{total[0]}</dt>
            <dd dir="auto" className="m-0 font-mono tabular-nums">{total[1]}</dd>
          </div>
        </dl>
        {action && <div>{action}</div>}
      </div>
    </section>
  );
}

/** Outline button (secondary action inside a card): a hairline border close to its background, light padding, 4px radius. */
export function OutlineButton({ type = "button", className, children, ...props }) {
  return (
    <button
      type={type}
      className={cx(
        "relative inline-flex cursor-pointer items-center justify-center rounded-ctl border border-border bg-surface px-2.5 py-1 text-small transition-colors",
        "enabled:hover:border-border-strong enabled:hover:bg-surface-2 disabled:cursor-default disabled:opacity-55",
        focusRing,
        className,
      )}
      {...props}
    >
      <TouchTarget />
      {children}
    </button>
  );
}

/** 12% tone tints (background and hairline) per shared tone. Literal class names so Tailwind finds them. */
const tints = {
  neutral: "border-border bg-surface-2",
  accent: "border-accent/12 bg-accent/12",
  success: "border-success/12 bg-success/12",
  warning: "border-warning/12 bg-warning/12",
  danger: "border-danger/12 bg-danger/12",
};

/**
 * Inline notice: a 12% tone tint and an inset rounded rail (`--rail`, 3px) on the inline-start side. `tone` is one of the
 * shared tones. For failures use ErrorNotice.
 */
export function Notice({ tone = "warning", children, className, ...props }) {
  return (
    <p role="status" className={cx("relative m-0 rounded-card border py-2.5 pe-3 ps-8 text-small", tints[tone], className)} {...props}>
      <span aria-hidden className={cx("absolute top-2.5 bottom-2.5 start-3 w-(--rail) rounded-full", solid[tone])} />
      {children}
    </p>
  );
}

/**
 * Message error: sits under the affected message, with retry and close. The user's message stays visible. Same 12% tint as the
 * notice and a stronger rail (`--rail-strong`, 4px); `tone` defaults to danger. The close button matches the utility ErrorBlock.
 */
export function ErrorNotice({ tone = "danger", children, onRetry, onClose, className, ...props }) {
  const { t } = useI18n();
  return (
    <div role="alert" className={cx("relative rounded-card border py-2.5 pe-12 ps-8 text-small", tints[tone], className)} {...props}>
      <span aria-hidden className={cx("absolute top-2.5 bottom-2.5 start-3 w-(--rail-strong) rounded-full", solid[tone])} />
      <p className="m-0">{children}</p>
      {onRetry && (
        <OutlineButton onClick={onRetry} className="mt-2">
          {t("action.retry")}
        </OutlineButton>
      )}
      <button
        type="button"
        aria-label={t("action.closeError")}
        onClick={onClose}
        className={cx(
          "absolute top-1.5 end-1.5 grid size-8 cursor-pointer place-items-center rounded-ctl text-muted hover:bg-surface-2 hover:text-fg",
          focusRing,
        )}
      >
        <TouchTarget />
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** Discreet running total, centered. A compact tag with a glyph and text; numbers inside are technical (`<m>`). */
export function SessionCounter({ children, className, ...props }) {
  return (
    <p
      {...props}
      className={cx("m-0 mx-auto flex w-fit items-center gap-2 rounded-ctl bg-surface-2 px-2 py-0.5 text-small text-muted", className)}
    >
      <Icon name="stack" size={16} />
      {children}
    </p>
  );
}

/**
 * Message field band: one bordered field on a `bg` band with a hairline and an upward edge shadow above. The send button is not a
 * separate object inside the field: it is its end cap, 48px wide with every pointer (already past the 40px touch target), full height, divided from the input by a single
 * rule and sharing the field's rounded corners, so field and button read as one control.
 * HTML first: it is a real `<form method="post" action>` with a named, required field, so it sends without script; script
 * enhances it (`onSend`) and stays on the page. The label (`composer.label`) is separate from the placeholder, visually hidden.
 * One focus ring at a time: the field rings while the text input has focus; the button rings on its own (`focusRing`).
 * Enabled, the button takes the accent; empty (`:invalid`) or sending, it drops to the quiet `surface-2` with a muted icon instead
 * of fading. The button is never disabled in the server HTML, so the form still works before and without script. `sending`
 * blocks duplicate sends, marks the form `aria-busy` and swaps the label; typed text stays in the field until sending succeeds.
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
      className={cx("relative grid gap-1.5 border-t border-border bg-bg px-4 py-2 shadow-edge-up", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== "" && !sending) onSend?.(text, () => setText(""));
      }}
      {...props}
    >
      <label htmlFor={id} className="sr-only">
        {t("composer.label")}
      </label>
      <div className="group flex items-stretch rounded-card border border-border-strong bg-surface has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus">
        <input
          id={id}
          name={name}
          required
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          dir="auto"
          className="min-w-0 flex-1 rounded-s-card bg-transparent px-3 py-2.5 text-prose outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label={sending ? t("composer.sending") : t("composer.send")}
          className={cx(
            "grid w-12 shrink-0 cursor-pointer place-items-center rounded-e-[calc(var(--radius-card)-1px)] border-s border-border-strong bg-accent text-accent-fg transition-colors",
            "enabled:hover:bg-accent-hover disabled:cursor-default disabled:bg-surface-2 disabled:text-muted",
            "group-has-[input:invalid]:bg-surface-2 group-has-[input:invalid]:text-muted group-has-[input:invalid]:hover:bg-surface-2",
            focusRing,
          )}
        >
          {sending ? (
            <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Icon name="send" size={20} />
          )}
        </button>
      </div>
      {footnote && <p className="m-0 text-center text-meta text-muted">{footnote}</p>}
    </form>
  );
}
