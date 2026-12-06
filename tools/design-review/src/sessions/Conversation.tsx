import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDate } from "./format.ts";
import { ask, runAgain } from "./queries.ts";
import { Status } from "./Status.tsx";
import type { History } from "./types.ts";

export type AgentState = { name: string | null; label: string | null; isRunning: boolean; seen: string[] };

/** A session's conversation: what the person asked, what agents answered, who is working on the open request, and a
 *  box to ask for another pair while no round is open. */
export function Conversation({ id, history, agent, canAsk }: { id: string; history: History; agent: AgentState; canAsk: boolean }) {
  const { t } = useTranslation();
  const date = useDate();
  const client = useQueryClient();
  const [text, setText] = useState("");
  const refresh = () => client.invalidateQueries({ queryKey: ["session", id] });
  const send = useMutation({
    mutationFn: () => ask.orThrow({ id, text }),
    onSuccess: () => {
      setText("");
      return refresh();
    },
  });
  const again = useMutation({ mutationFn: () => runAgain.orThrow({ id }), onSuccess: refresh });
  const request = history.request;
  return (
    <section className="card conversation" aria-labelledby="chat-h">
      <h3 id="chat-h">{t("sessions.chat.heading")}</h3>
      <ol className="messages">
        {(history.messages ?? []).map((m) => (
          <li key={`${m.at}${m.from}`} data-from={m.from}>
            <span className="note">
              {m.from === "person" ? t("sessions.chat.you") : t("sessions.chat.agent", { by: m.by ?? "" })}, {date(m.at)}
            </span>
            <p>{m.text}</p>
          </li>
        ))}
      </ol>
      {request ? (
        <div aria-live="polite" className="note" data-waiting="">
          {request.takenBy ? (
            <p>
              {agent.isRunning || !agent.name ? t("sessions.chat.working", { agent: request.takenBy }) : t("sessions.chat.taken", { agent: request.takenBy })}
            </p>
          ) : agent.label ? (
            <p>{t("sessions.chat.waitingFor", { agent: agent.label })}</p>
          ) : (
            <p>{t("sessions.chat.waitingAny")}</p>
          )}
          {!agent.name ? <p>{agent.seen.length ? t("sessions.chat.seen", { agents: agent.seen.join(", ") }) : t("sessions.chat.noneSeen")}</p> : null}
          {agent.name && !request.takenBy && !agent.isRunning ? (
            <button type="button" disabled={again.isPending} onClick={() => again.mutate()}>
              {t("sessions.chat.runAgain", { agent: agent.label ?? agent.name })}
            </button>
          ) : null}
        </div>
      ) : null}
      {canAsk ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            send.mutate();
          }}
        >
          <label htmlFor="ask">{request ? t("sessions.chat.askLabel") : t("sessions.chat.ask")}</label>
          <textarea id="ask" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row">
            <button type="submit" data-primary="" disabled={send.isPending || !text.trim()}>
              {t("sessions.chat.send")}
            </button>
          </div>
        </form>
      ) : null}
      <Status mutation={send} />
      <Status mutation={again} />
    </section>
  );
}
