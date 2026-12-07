import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useDate } from "./format.ts";
import { drop, runAgain } from "./queries.ts";
import { Status } from "../shared/Status.tsx";
import type { ViewRef } from "../gallery/ui.ts";
import type { Message, SessionRequest } from "./types.ts";

export type AgentState = { name: string | null; label: string | null; isRunning: boolean };

/** A session's lines in the chat: what the person asked, what agents answered, and while its rounds are being made,
 *  who is working on them, with Run again and Drop. */
export function ChatLines({
  id,
  messages,
  request,
  agent,
  seen,
  references = [],
}: {
  id: string;
  messages: Message[];
  request: SessionRequest | null;
  agent: AgentState;
  seen: string[];
  references?: ViewRef[];
}) {
  const { t } = useTranslation();
  const date = useDate();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries();
  const again = useMutation({ mutationFn: () => runAgain.orThrow({ id }), onSuccess: refresh });
  const dropped = useMutation({ mutationFn: () => drop.orThrow({ id }), onSuccess: refresh });
  return (
    <>
      <ol className="messages">
        {messages.map((m, i) => (
          <li key={`${m.at}${m.from}${m.text.length}`} data-from={m.from}>
            <span className="note">
              {m.from === "person" ? t("sessions.chat.you") : t("sessions.chat.agent", { by: m.by ?? "" })}, {date(m.at)}
            </span>
            <p>{m.text}</p>
            {i === 0 && references.length ? (
              <ul className="chips" aria-label={t("sessions.chat.references")}>
                {references.map((r) => (
                  <li key={`${r.kind}/${r.name}`}>{t(`gallery.kind.${r.kind}`, { name: r.name })}</li>
                ))}
              </ul>
            ) : null}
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
          {!agent.name ? <p>{seen.length ? t("sessions.chat.seen", { agents: seen.join(", ") }) : t("sessions.chat.noneSeen")}</p> : null}
          <div className="row">
            {agent.name && !request.takenBy && !agent.isRunning ? (
              <button type="button" disabled={again.isPending} onClick={() => again.mutate()}>
                {t("sessions.chat.runAgain", { agent: agent.label ?? agent.name })}
              </button>
            ) : null}
            <button type="button" disabled={dropped.isPending} onClick={() => dropped.mutate()}>
              {t("sessions.chat.drop")}
            </button>
          </div>
        </div>
      ) : null}
      <Status mutation={again} />
      <Status mutation={dropped} />
    </>
  );
}
