// Whole-screen scenario for the "sleek conversational" style. React + Tailwind v4, tokens in ../tokens.css, building blocks in
// ./examples.jsx and ../common/examples.jsx. Copy and adapt; do not import into an app.
//   ChatMeta  a chat whose stream also carries meta-information about the conversation itself: model, tool calls, branches,
//             context use and cost. On a large screen the same facts sit in a details panel beside the conversation.
// Text rules: UI text and meta lines come from the catalog; the conversation itself (what people and the model said) is
// content, shown as it is. Technical text is mono (`<m>` in the catalog, `Mono` in content).
import { useState } from "react";
import { Meter, Mono, Panel, Preferences, loadTone } from "../common/examples.jsx";
import { I18nProvider, useI18n } from "../i18n/react.jsx";
import { AssistantMessage, ChatHeader, Composer, ErrorNotice, LedgerCard, leader, MetaMessage, Notice, OutlineButton, SessionCounter, UserMessage } from "./examples.jsx";

const CONTEXT = { used: 81920, max: 128000 };

/** The facts of the conversation as a definition list: labels at the start, dotted leaders, mono values at the end. */
function Details({ t, rich, format }) {
  const ratio = CONTEXT.used / CONTEXT.max;
  const rows = [
    [t("chatmeta.model"), <Mono key="m">aurora-2</Mono>],
    [t("chatmeta.started"), <Mono key="s">{format.time(new Date("2026-11-01T14:02:07"))}</Mono>],
    [t("chatmeta.messages"), <Mono key="n">{format.number(14)}</Mono>],
    [t("chatmeta.branches"), <Mono key="b">{format.number(2)}</Mono>],
    [t("chatmeta.cost"), <Mono key="c">{format.currency(0.42, "USD")}</Mono>],
  ];
  return (
    <Panel title={t("chatmeta.details")}>
      <dl className="m-0 grid gap-2 text-small">
        {rows.map(([k, v], i) => (
          <div key={i} className="flex items-end gap-2">
            <dt className={`${leader} text-muted`}>{k}</dt>
            <dd className="m-0">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 grid gap-1.5 border-t border-border pt-3">
        <Meter value={CONTEXT.used} max={CONTEXT.max} caption={t("chatmeta.context")} display={format.percent(ratio, 0)} tone={loadTone(ratio)} />
        <p className="m-0 text-meta text-muted">{rich("chatmeta.contextUsed", { used: format.number(CONTEXT.used), max: format.number(CONTEXT.max) })}</p>
      </div>
    </Panel>
  );
}

/**
 * Layout: a centered frame up to 1040px; from `lg` the conversation and a 280px details column sit side by side. Both widths are
 * layout measures of this scenario, not tokens (the system has no width tokens). Preferences live in the header menu (a native
 * `<details>`), so phones reach them too; the details column only appears where there is room for it.
 */
export function ChatMeta() {
  const { t, rich, locale, format } = useI18n();
  const [error, setError] = useState(true);
  return (
    <div className="mx-auto grid h-dvh max-w-[1040px] grid-cols-1 bg-bg text-fg lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-4 lg:p-4">
      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-surface lg:rounded-card lg:border lg:border-border">
        <ChatHeader brand="chat" homeHref="/" title="Billing refactor" tag={locale.split("-")[0].toUpperCase()} menu={<Preferences />} />
        <main className="min-h-0 overflow-y-auto px-4 py-4">
          <div role="log" aria-live="polite" className="grid auto-rows-max content-start gap-4">
            <MetaMessage>{rich("meta.model", { name: "aurora-2", time: format.time(new Date("2026-11-01T14:02:07")) })}</MetaMessage>
            {/* The conversation is content, not UI text: it is shown as written. */}
            <UserMessage>Why do some subscription renewals produce two invoices?</UserMessage>
            <MetaMessage>{rich("meta.tool", { name: "search_repo", ms: format.unit(340, "millisecond") })}</MetaMessage>
            <AssistantMessage>
              The renewal job and the webhook handler both call <Mono>createInvoice</Mono>, and nothing makes the second call a no-op. <strong>Pass an idempotency key</strong> built from the subscription id and the billing period, and the duplicate becomes a lookup.
            </AssistantMessage>
            <MetaMessage>{rich("meta.firstToken", { ms: format.unit(820, "millisecond") })}</MetaMessage>
            <LedgerCard
              source={t("usage.title")}
              rows={[
                [t("usage.input"), rich("usage.tokens", { count: 1820 })],
                [t("usage.output"), rich("usage.tokens", { count: 460 })],
              ]}
              total={[t("usage.total"), rich("usage.tokens", { count: 2280 })]}
              action={<OutlineButton>{t("usage.details")}</OutlineButton>}
            >
              {t("usage.note")}
            </LedgerCard>
            <UserMessage>Do it, and keep the old behavior behind a flag.</UserMessage>
            <MetaMessage>{rich("meta.branched", { n: 4 })}</MetaMessage>
            <Notice>{rich("usage.limit", { count: 12 })}</Notice>
            {error && (
              <ErrorNotice onRetry={() => setError(false)} onClose={() => setError(false)}>
                {t("chat.sendFailed")}
              </ErrorNotice>
            )}
            <SessionCounter>{rich("usage.session", { count: 8210 })}</SessionCounter>
          </div>
        </main>
        <Composer action="/messages" placeholder={t("composer.placeholder")} footnote={t("composer.footnote")} sending={false} onSend={(_, done) => done()} />
      </div>
      <aside className="hidden content-start gap-4 lg:grid">
        <Details t={t} rich={rich} format={format} />
      </aside>
    </div>
  );
}

/** A scenario wired to the i18n wrapper. `locale` picks the starting language. */
export function Demo({ locale = "en" }) {
  return (
    <I18nProvider initialLocale={locale}>
      <ChatMeta />
    </I18nProvider>
  );
}
