import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChatLines } from "./ChatLines.tsx";
import { useDate } from "./format.ts";
import { PromptForm } from "./PromptForm.tsx";
import { homeQuery, startFromPlan } from "./queries.ts";
import { Status } from "../shared/Status.tsx";
import { useStickToEnd } from "../shared/stick-to-end.ts";
import type { SessionSummary } from "./types.ts";

const ENDED = new Set(["finished", "dropped"]);

/** A session in a list: its name, where it is and how far its review has gone. */
function SessionItem({ session: s }: { session: SessionSummary }) {
  const { t } = useTranslation();
  const date = useDate();
  const outcome = s.outcome?.result === "finished" ? s.outcome : null;
  return (
    <li>
      <a className="side-item" href={`/sessions/${s.id}`}>
        <span className="name">{s.title ?? s.prompt}</span>
        <span className="meta">
          {[
            t(`sessions.state.${s.state}`),
            s.rounds ? t("sessions.home.progress", { decided: s.decided, count: s.rounds }) : null,
            outcome?.release ? t("sessions.home.released", { version: outcome.release.version }) : null,
            outcome?.followUp ? t("sessions.home.followUp") : null,
            s.follows ? t("sessions.home.follows") : null,
            t("sessions.home.meta", { system: s.system, version: s.version, date: date(s.startedAt) }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </a>
    </li>
  );
}

/** The home screen: the chat that asks for sessions, and beside it the sessions to review and the finished ones. */
export function Home() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery);
  const stream = useStickToEnd<HTMLDivElement>(home.data?.chat.reduce((n, e) => n + e.messages.length + 1, 0) ?? 0);
  const [chosen, setChosen] = useState("");
  const begin = useMutation({
    mutationFn: (plan: string) => startFromPlan.orThrow({ plan }),
    onSuccess: ({ id }) => window.location.assign(`/sessions/${id}`),
  });
  if (!home.data) return <Status query={home} />;
  const { chat, sessions, plans, agentStates, seen } = home.data;
  const open = sessions.filter((s) => !ENDED.has(s.state));
  const ended = sessions.filter((s) => ENDED.has(s.state));
  const usable = plans.filter((p) => !p.problems.length);
  const plan = chosen || usable[0]?.name || "";
  return (
    <div className="home">
      <section className="panel conversation" aria-labelledby="chat-h">
        <header className="panel-head">
          <h2 id="chat-h">{t("sessions.home.chat")}</h2>
        </header>
        <div className="panel-body" ref={stream.ref} onScroll={stream.onScroll}>
          {chat.length ? (
            <ol className="chat">
              {chat.map((entry) => (
                <li key={entry.session.id} data-state={entry.session.state}>
                  <ChatLines
                    id={entry.session.id}
                    messages={entry.messages}
                    request={entry.session.state === "generating" ? entry.request : null}
                    agent={agentStates[entry.session.id] ?? { name: null, label: null, isRunning: false }}
                    seen={seen}
                    references={entry.references}
                  />
                  {entry.session.state === "generating" ? null : (
                    <p className="chat-session">
                      <a href={`/sessions/${entry.session.id}`}>{entry.session.title ?? entry.session.prompt}</a>{" "}
                      <span className="note">
                        {t(`sessions.state.${entry.session.state}`)}
                        {entry.session.rounds ? ` · ${t("sessions.home.progress", { decided: entry.session.decided, count: entry.session.rounds })}` : ""}
                      </span>
                    </p>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="note">{t("sessions.home.noChat")}</p>
          )}
        </div>
        <PromptForm systems={home.data.systems} agents={home.data.agents} agentsProblem={home.data.agentsProblem} />
      </section>
      <aside className="side">
        <section className="panel" aria-labelledby="open-h">
          <header className="panel-head">
            <h2 id="open-h">{t("sessions.home.open")}</h2>
          </header>
          {open.length ? (
            <ul className="side-list">
              {open.map((s) => (
                <SessionItem key={s.id} session={s} />
              ))}
            </ul>
          ) : (
            <p className="panel-body note">{t("sessions.home.noOpen")}</p>
          )}
          <details className="fold">
            <summary>{t("sessions.home.fromPlan")}</summary>
            <div className="stack">
              <p className="note">{t("sessions.home.planNote")}</p>
              {usable.length ? (
                <div className="row">
                  <label htmlFor="plan">{t("sessions.home.plan")}</label>
                  <select id="plan" value={plan} onChange={(e) => setChosen(e.target.value)}>
                    {usable.map((p) => (
                      <option key={p.name} value={p.name}>
                        {t("sessions.home.planOption", { name: p.name, title: p.title })}
                      </option>
                    ))}
                  </select>
                  <button type="button" disabled={begin.isPending} onClick={() => begin.mutate(plan)}>
                    {t("sessions.home.begin")}
                  </button>
                </div>
              ) : null}
              {plans
                .filter((p) => p.problems.length)
                .map((p) => (
                  <p key={p.name} data-tone="bad">
                    {t("sessions.home.badPlan", { plan: p.name, problems: p.problems.join("; ") })}
                  </p>
                ))}
              <Status mutation={begin} />
            </div>
          </details>
        </section>
        <section className="panel" aria-labelledby="history-h">
          <header className="panel-head">
            <h2 id="history-h">{t("sessions.home.history")}</h2>
          </header>
          {ended.length ? (
            <ul className="side-list">
              {ended.map((s) => (
                <SessionItem key={s.id} session={s} />
              ))}
            </ul>
          ) : (
            <p className="panel-body note">{t("sessions.home.noHistory")}</p>
          )}
        </section>
      </aside>
    </div>
  );
}
