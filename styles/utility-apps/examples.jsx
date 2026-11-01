// Reference examples for the "sleek utility" style: React + Tailwind v4, using the tokens in ../tokens.css.
// They translate the patterns of fluffy-companion and dd2-companion into utilities. Copy and adapt; do not import.
// Rules every example follows: text comes from the message catalog through the wrapper in ../i18n, never inline; only logical utilities
// (ps-, pe-, border-s-, text-start, text-end...) so the layout mirrors in right-to-left locales.
import { useEffect, useState } from "react";
import { I18nProvider, locales, useI18n } from "../i18n/react.jsx";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** Buttons. Primary: the region's main action (one per region). Secondary: the rest. Small: row action. */
export function Button({ variant = "secondary", className = "", ...props }) {
  const base = `inline-flex items-center justify-center gap-2 rounded-ctl text-body cursor-pointer transition-colors
    disabled:opacity-55 disabled:cursor-default ${focus}`;
  const variants = {
    primary: "bg-accent text-accent-fg font-semibold px-3 py-1 hover:enabled:bg-accent-hover",
    secondary: "border border-border bg-surface-2 px-3 py-1 hover:enabled:border-accent",
    danger: "bg-danger text-surface font-semibold px-4 py-2 hover:enabled:opacity-90",
    small: "border border-border bg-surface-2 text-meta px-2 py-0.5 hover:enabled:border-accent",
    link: "text-accent px-0 underline underline-offset-2 hover:enabled:no-underline",
  };
  return <button type="button" className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

const tones = {
  neutral: "bg-surface-2 text-muted",
  active: "bg-accent/12 text-accent",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
};

/** Status chip. The text always says the state; color only reinforces it. */
export function Chip({ tone = "neutral", children }) {
  return (
    <span className={`inline-block rounded-full px-2 text-meta font-semibold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

// The state edge sits on the inline-start side, so it follows the reading direction.
const rails = {
  accent: "border-s-accent",
  success: "border-s-success",
  warning: "border-s-warning",
  danger: "border-s-danger",
};

/** Non-error notice: 3px rail on the inline-start edge, neutral background. A card's state uses the same rail. */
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
export function ErrorBlock({ title, children, onRetry, onClose }) {
  const { t } = useI18n();
  return (
    <section role="alert" className="grid gap-2 rounded-ctl border border-danger border-s-4 bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-body text-danger">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("action.closeError")}
          className={`grid size-8 place-items-center rounded-ctl text-muted hover:bg-surface-2 hover:text-fg ${focus}`}
        >
          ×
        </button>
      </div>
      <p className="m-0">{children}</p>
      {onRetry && (
        <div className="flex gap-2">
          <Button onClick={onRetry}>{t("action.retry")}</Button>
        </div>
      )}
    </section>
  );
}

/** Connection: dot + text. The dot is never the only signal. `state` is an identifier, not display text. */
export function Connection({ state }) {
  const { t } = useI18n();
  const dot = { live: "bg-success", connecting: "bg-muted", reconnecting: "bg-danger" }[state];
  return (
    <span className="inline-flex items-center gap-1 text-meta text-muted">
      <span aria-hidden className={`size-2 rounded-full ${dot}`} />
      {t(`conn.${state}`)}
    </span>
  );
}

/** Data card with a state edge, compact header and table. The table scrolls inside its own card. */
export function DataCard({ title, state, tone = "success", rows }) {
  const { t, format } = useI18n();
  return (
    <article className={`animate-enter overflow-hidden rounded-ctl border border-border border-s-[3px] bg-surface ${rails[tone]}`}>
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b border-border px-3 py-2">
        <h2 className="min-w-0 truncate text-body">{title}</h2>
        <Chip tone={tone}>{state}</Chip>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-surface-2 text-meta font-semibold text-muted">
              <th className="px-3 py-1 text-start">{t("table.name")}</th>
              <th className="px-3 py-1 text-end">{t("table.damage")}</th>
              <th className="px-3 py-1 text-end">{t("table.dps")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-b-0">
                {/* `name` is data (a player or monster name), so it is shown as-is; `dir="auto"` isolates its direction. */}
                <td className="px-3 py-1 font-semibold whitespace-nowrap" dir="auto">{r.name}</td>
                <td className="px-3 py-1 text-end font-mono text-small tabular-nums">{format.compact(r.damage)}</td>
                <td className="px-3 py-1 text-end font-mono text-small tabular-nums">{format.number(r.dps)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
      className={`grid w-full gap-0.5 rounded-ctl border-s-[3px] border-s-transparent ps-[9px] pe-3 py-2 text-start hover:bg-surface-2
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
          <span className="block rounded-[4px] px-3 py-1 text-muted peer-checked:bg-surface peer-checked:text-fg peer-checked:ring-1 peer-checked:ring-border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-focus">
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

function Screen() {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useState("neutral");
  const [mode, setMode] = useState("system");
  useThemeAttributes(theme, mode);
  const [error, setError] = useState(true);
  return (
    <div className="grid auto-rows-max gap-4 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented legend={t("theme.label")} value={theme} onChange={setTheme} options={[["neutral", t("theme.neutral")], ["teal-warm", t("theme.tealWarm")]]} />
        <Segmented legend={t("mode.label")} value={mode} onChange={setMode} options={[["system", t("mode.system")], ["light", t("mode.light")], ["dark", t("mode.dark")]]} />
        {/* Language names are shown in their own language, so a user can always find theirs. */}
        <Segmented legend={t("locale.label")} value={locale} onChange={setLocale} options={Object.entries(locales).map(([id, l]) => [id, l.name])} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Connection state="live" />
        <Chip tone="active">{t("queue.count", { count: 3 })}</Chip>
        <Button variant="primary">{t("action.install")}</Button>
        <Button>{t("action.refresh")}</Button>
        <Button variant="small">{t("action.details")}</Button>
      </div>
      {error && (
        <ErrorBlock title={t("error.loadTitle")} onRetry={() => setError(false)} onClose={() => setError(false)}>
          {t("error.gameFolder")}
        </ErrorBlock>
      )}
      <Notice>{t("notice.versionMismatch")}</Notice>
      <DataCard
        title="Ogre Alpha"
        state={t("card.state.fight")}
        rows={[
          { id: 1, name: "You", damage: 12400, dps: 310 },
          { id: 2, name: "Pawn", damage: 8100, dps: 202 },
        ]}
      />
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
