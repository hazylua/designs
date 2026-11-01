// Reference examples for the "sleek conversational" style: React + Tailwind v4, using the tokens in ../tokens.css.
// They rebuild the reference chat screen (phone, 390px) with generic content. Copy and adapt; do not import.
// Rules every example follows: text comes from the message catalog through the wrapper in ../i18n, never inline; only logical utilities
// (ps-, pe-, start-, end-...) so the layout mirrors in right-to-left locales.
import { useState } from "react";
import { I18nProvider, useI18n } from "../i18n/react.jsx";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** `tag` is the active locale code, shown as a neutral chip. Icon buttons are 40px and named by `t()`. */
export function Header({ title, tag, onMenu, onNew }) {
  const { t } = useI18n();
  const icon = `grid size-10 place-items-center rounded-full text-fg hover:bg-surface-2 ${focus}`;
  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-2">
      <button type="button" aria-label={t("chat.menu")} onClick={onMenu} className={icon}>
        ☰
      </button>
      <h1 className="flex items-center gap-2 text-title">
        {title}
        {tag && <span className="rounded-md bg-surface-2 px-2 text-meta font-semibold text-muted">{tag}</span>}
      </h1>
      <button type="button" aria-label={t("chat.new")} onClick={onNew} className={icon}>
        ✎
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
      <p dir="auto" className="m-0 max-w-[80%] rounded-bubble bg-surface-2 px-4 py-3 text-prose">{children}</p>
    </div>
  );
}

export function AssistantMessage({ children }) {
  return <div dir="auto" className="text-prose [&_strong]:font-semibold">{children}</div>;
}

/**
 * Ledger card: a state edge on top (one semantic color, clipped by the radius), header, sentence, and a mono ledger
 * with values on the inline-end side. The total is bold. Values arrive already formatted for the locale.
 */
export function LedgerCard({ tone = "accent", source, children, rows, total, action }) {
  const edge = { accent: "bg-accent", warning: "bg-warning", danger: "bg-danger", success: "bg-success" }[tone];
  return (
    <section className="animate-enter overflow-hidden rounded-card border border-border bg-bg">
      <div aria-hidden className={`h-1 ${edge}`} />
      <div className="grid gap-3 p-4">
        <h3 className="text-prose">{source}</h3>
        <p className="m-0 text-small text-muted">{children}</p>
        <dl className="m-0 grid gap-1 border-t border-dashed border-border-strong pt-3 font-mono text-small tabular-nums">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="m-0">{v}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 font-bold">
            <dt>{total[0]}</dt>
            <dd className="m-0">{total[1]}</dd>
          </div>
        </dl>
        {action && <div>{action}</div>}
      </div>
    </section>
  );
}

/** Outline pill button (secondary action inside a card). */
export function PillButton({ className = "", ...props }) {
  return (
    <button
      type="button"
      className={`rounded-full border border-border-strong bg-transparent px-4 py-2 text-small hover:bg-surface-2 ${focus} ${className}`}
      {...props}
    />
  );
}

/** Inline notice: tinted background and an inset rounded rail on the inline-start side. For failures use ErrorNotice. */
export function Notice({ tone = "warning", children }) {
  const tint = { warning: "bg-warning/10 border-warning/30", accent: "bg-accent/10 border-accent/30" }[tone];
  const rail = { warning: "bg-warning", accent: "bg-accent" }[tone];
  return (
    <p role="status" className={`relative m-0 rounded-card border py-3 pe-4 ps-8 text-small ${tint}`}>
      <span aria-hidden className={`absolute top-3 bottom-3 start-3 w-1 rounded-full ${rail}`} />
      {children}
    </p>
  );
}

/** Message error: sits under the affected message, with retry and close. The user's message stays visible. */
export function ErrorNotice({ children, onRetry, onClose }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="relative rounded-card border border-danger/40 bg-danger/10 py-3 pe-12 ps-8 text-small">
      <span aria-hidden className="absolute top-3 bottom-3 start-3 w-1 rounded-full bg-danger" />
      <p className="m-0">{children}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`mt-2 rounded-full border border-danger px-3 py-1 text-small ${focus}`}>
          {t("action.retry")}
        </button>
      )}
      <button
        type="button"
        aria-label={t("action.closeError")}
        onClick={onClose}
        className={`absolute top-1 end-1 grid size-10 place-items-center rounded-full hover:bg-danger/10 ${focus}`}
      >
        ×
      </button>
    </div>
  );
}

/** Discreet counter, centered. Neutral chip with icon and text. */
export function SessionPill({ children }) {
  return (
    <p className="m-0 mx-auto flex w-fit items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-small text-muted">
      <span aria-hidden>▤</span>
      {children}
    </p>
  );
}

/**
 * Message field: a pill with a strong outline and a round send button in the theme's accent color (ink in `neutral`).
 * `sending` blocks duplicate sends and swaps the label; typed text stays in the field until sending succeeds.
 */
export function Composer({ placeholder, footnote, sending, onSend }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const empty = text.trim() === "";
  return (
    <form
      className="grid gap-2 bg-surface px-4 pt-2 pb-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty && !sending) onSend(text, () => setText(""));
      }}
    >
      <div className="flex items-center gap-2 rounded-full border border-border-strong bg-surface py-1.5 pe-1.5 ps-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          dir="auto"
          className="min-w-0 flex-1 bg-transparent py-2 text-prose outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={empty || sending}
          aria-label={sending ? t("composer.sending") : t("composer.send")}
          className={`grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-fg disabled:opacity-40 ${focus}`}
        >
          {sending ? <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-accent-fg border-t-transparent" /> : "↑"}
        </button>
      </div>
      {footnote && <p className="m-0 text-center text-meta text-muted">{footnote}</p>}
    </form>
  );
}

function Screen() {
  const { t, rich, locale } = useI18n();
  const [error, setError] = useState(true);
  return (
    <div className="mx-auto grid h-dvh max-w-[720px] grid-rows-[auto_minmax(0,1fr)_auto] bg-surface">
      <Header title={t("chat.title")} tag={locale.split("-")[0].toUpperCase()} />
      <main role="log" aria-live="polite" className="grid auto-rows-max content-start gap-4 overflow-y-auto px-4 py-4">
        <UserMessage>{t("chat.user1")}</UserMessage>
        <AssistantMessage>{rich("chat.assistant1")}</AssistantMessage>
        <LedgerCard
          tone="accent"
          source={t("usage.title")}
          rows={[
            [t("usage.input"), t("usage.tokens", { count: 182 })],
            [t("usage.output"), t("usage.tokens", { count: 96 })],
          ]}
          total={[t("usage.total"), t("usage.tokens", { count: 278 })]}
          action={<PillButton>{t("usage.details")}</PillButton>}
        >
          {t("usage.note")}
        </LedgerCard>
        <UserMessage>{t("chat.user2")}</UserMessage>
        <Notice>{rich("usage.limit", { count: 12 })}</Notice>
        {error && (
          <ErrorNotice onRetry={() => setError(false)} onClose={() => setError(false)}>
            {t("chat.sendFailed")}
          </ErrorNotice>
        )}
        <SessionPill>{t("usage.session", { count: 1210 })}</SessionPill>
      </main>
      <Composer placeholder={t("composer.placeholder")} footnote={t("composer.footnote")} sending={false} onSend={(_, done) => done()} />
    </div>
  );
}

/** A full screen wired to the i18n wrapper. `locale` picks the starting language. */
export function Demo({ locale = "en" }) {
  return (
    <I18nProvider initialLocale={locale}>
      <Screen />
    </I18nProvider>
  );
}
