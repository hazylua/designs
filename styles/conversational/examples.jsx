// Reference examples for the "sleek conversational" style: React + Tailwind v4, using the tokens in ../tokens.css.
// They are the building blocks of the scenario in ./scenarios.jsx. Copy and adapt; do not import into an app.
// Rules every example follows: text comes from the message catalog through the wrapper in ../i18n, never inline; only logical
// utilities (ps-, pe-, start-, end-...) so the layout mirrors in right-to-left locales; technical text is mono.
// Surfaces: the conversation sits on `surface`; the header and the message field are bands on `bg` with a hard edge shadow,
// so they never blend into the page behind them.
import { useState } from "react";
import { Brand, Chip, Icon, focus } from "../common/examples.jsx";
import { useI18n } from "../i18n/react.jsx";

/**
 * `brand` is the tool's name for the wordmark (hazylua://name), a small line above the conversation title, centered between the
 * two icon buttons. `tag` is the active locale code, a technical label shown as a mono chip. Icon buttons are square, 40px and named by `t()`.
 */
export function ChatHeader({ brand, title, tag, onMenu, onNew }) {
  const { t } = useI18n();
  const icon = `grid size-10 place-items-center rounded-ctl text-fg hover:bg-surface-2 ${focus}`;
  return (
    <header className="relative z-10 flex h-14 items-center justify-between border-b border-border bg-bg px-2 shadow-edge">
      <button type="button" aria-label={t("chat.menu")} onClick={onMenu} className={icon}>
        <Icon name="menu" size={20} />
      </button>
      <div className="grid justify-items-center gap-0.5">
        <Brand name={brand} href="/" className="text-meta" />
        <h1 className="flex items-center gap-2 text-title leading-none">
          {title}
          {tag && <Chip mono>{tag}</Chip>}
        </h1>
      </div>
      <button type="button" aria-label={t("chat.new")} onClick={onNew} className={icon}>
        <Icon name="newChat" size={20} />
      </button>
    </header>
  );
}

/**
 * User message: bubble on the inline-end side (right in LTR, left in RTL), at most ~80% of the column.
 * The assistant's has no bubble. `dir="auto"` lets a message typed in another script set its own direction.
 */
export function UserMessage({ children }) {
  return (
    <div className="flex justify-end">
      <p dir="auto" className="m-0 max-w-[80%] rounded-bubble bg-surface-2 px-3 py-2 text-prose">{children}</p>
    </div>
  );
}

export function AssistantMessage({ children }) {
  return <div dir="auto" className="text-prose [&_strong]:font-semibold">{children}</div>;
}

/**
 * Meta message: a centered, quiet line that says something about the conversation itself (model, tool call, branch, context),
 * between two hairlines. Technical values inside it are mono (`<m>` in the catalog message).
 */
export function MetaMessage({ children }) {
  return (
    <p className="m-0 flex items-center gap-3 text-meta text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
      <span className="max-w-[85%] text-center">{children}</span>
    </p>
  );
}

/**
 * Ledger card: a state edge on top (one semantic color, clipped by the radius), header, sentence, and a mono ledger with dotted
 * leaders from each label to its value, like a receipt. The card has no fill of its own: it shares the background of what it sits
 * on, so it is delimited with a dotted border (a box the same color as its background never gets a solid hairline). The total is
 * bold. Values arrive already formatted for the locale and sit at the inline-end side in mono.
 */
export function LedgerCard({ tone = "accent", source, children, rows, total, action }) {
  const edge = { accent: "bg-accent", warning: "bg-warning", danger: "bg-danger", success: "bg-success" }[tone];
  return (
    <section className="animate-enter overflow-hidden rounded-card border border-dotted border-border-strong bg-transparent">
      <div aria-hidden className={`h-1 ${edge}`} />
      <div className="grid gap-3 p-3">
        <h3 className="text-prose">{source}</h3>
        <p className="m-0 text-small text-muted">{children}</p>
        <dl className="m-0 grid gap-1.5 border-t border-dashed border-border-strong pt-3 font-mono text-small tabular-nums">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-end gap-2">
              <dt className="text-muted">{k}</dt>
              <span aria-hidden className="mb-[0.3em] flex-1 border-b border-dotted border-border-strong" />
              <dd className="m-0 font-semibold" dir="ltr">{v}</dd>
            </div>
          ))}
          <div className="flex items-end gap-2 pt-1 font-bold">
            <dt>{total[0]}</dt>
            <span aria-hidden className="mb-[0.3em] flex-1 border-b border-dotted border-border-strong" />
            <dd className="m-0" dir="ltr">{total[1]}</dd>
          </div>
        </dl>
        {action && <div>{action}</div>}
      </div>
    </section>
  );
}

/** Outline button (secondary action inside a card): a hairline border close to its background, light padding, 4px radius. */
export function OutlineButton({ className = "", ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-ctl border border-border bg-surface px-2.5 py-1 text-small cursor-pointer transition-colors
        hover:enabled:border-border-strong hover:enabled:bg-surface-2 disabled:opacity-55 disabled:cursor-default pointer-coarse:min-h-10 ${focus} ${className}`}
      {...props}
    />
  );
}

/** Inline notice: tinted background and an inset rounded rail on the inline-start side. For failures use ErrorNotice. */
export function Notice({ tone = "warning", children }) {
  const tint = { warning: "bg-warning/10 border-warning/30", accent: "bg-accent/10 border-accent/30" }[tone];
  const rail = { warning: "bg-warning", accent: "bg-accent" }[tone];
  return (
    <p role="status" className={`relative m-0 rounded-card border py-2.5 pe-3 ps-8 text-small ${tint}`}>
      <span aria-hidden className={`absolute top-2.5 bottom-2.5 start-3 w-1 rounded-full ${rail}`} />
      {children}
    </p>
  );
}

/** Message error: sits under the affected message, with retry and close. The user's message stays visible. */
export function ErrorNotice({ children, onRetry, onClose }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="relative rounded-card border border-danger/40 bg-danger/10 py-2.5 pe-12 ps-8 text-small">
      <span aria-hidden className="absolute top-2.5 bottom-2.5 start-3 w-1 rounded-full bg-danger" />
      <p className="m-0">{children}</p>
      {onRetry && (
        <OutlineButton onClick={onRetry} className="mt-2 border-danger">
          {t("action.retry")}
        </OutlineButton>
      )}
      <button
        type="button"
        aria-label={t("action.closeError")}
        onClick={onClose}
        className={`absolute top-1 end-1 grid size-10 place-items-center rounded-ctl hover:bg-danger/10 ${focus}`}
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** Discreet running total, centered. A compact tag with a glyph and text; numbers inside are technical (`<m>`). */
export function SessionCounter({ children }) {
  return (
    <p className="m-0 mx-auto flex w-fit items-center gap-2 rounded-ctl bg-surface-2 px-2 py-0.5 text-small text-muted">
      <Icon name="stack" size={14} />
      {children}
    </p>
  );
}

/**
 * Message field band: one bordered field on a `bg` band with a hairline above. The send button is not a separate object inside
 * the field: it is its end cap, full height, divided from the input by a single rule and sharing the field's rounded corners, so
 * field and button read as one control. Enabled, it takes the accent; disabled (empty field or sending), it drops to the quiet
 * `surface-2` with a muted icon instead of fading. The icon is an SVG arrow (20px). `sending` blocks duplicate sends and swaps the
 * label; typed text stays in the field until sending succeeds.
 */
export function Composer({ placeholder, footnote, sending, onSend }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const empty = text.trim() === "";
  return (
    <form
      className="grid gap-1.5 border-t border-border bg-bg px-3 pt-2 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty && !sending) onSend(text, () => setText(""));
      }}
    >
      <div className="flex items-stretch overflow-hidden rounded-card border border-border-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          dir="auto"
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-prose outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={empty || sending}
          aria-label={sending ? t("composer.sending") : t("composer.send")}
          className="grid w-12 shrink-0 place-items-center border-s border-border-strong bg-accent text-accent-fg transition-colors enabled:hover:bg-accent-hover disabled:bg-surface-2 disabled:text-muted focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus pointer-coarse:w-14"
        >
          {sending ? <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="send" size={20} />}
        </button>
      </div>
      {footnote && <p className="m-0 text-center text-meta text-muted">{footnote}</p>}
    </form>
  );
}
