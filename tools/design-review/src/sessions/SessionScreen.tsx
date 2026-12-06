import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useDate } from "./format.ts";
import { Conversation } from "./Conversation.tsx";
import { KeptView } from "./KeptView.tsx";
import { NextStep } from "./NextStep.tsx";
import { sessionQuery } from "./queries.ts";
import { RoundView } from "./RoundView.tsx";
import { Status } from "./Status.tsx";
import { Summary } from "./Summary.tsx";

/** One session: its open round, or the rounds so far and what comes next. */
export function SessionScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const date = useDate();
  const session = useQuery(sessionQuery(id));
  if (!session.data) return <Status query={session} />;
  const { history: h } = session.data;
  const last = h.rounds.at(-1);
  const open = last && last.verdict === null ? last : null;
  return (
    <>
      <header className="session-head">
        <a href="/">{t("sessions.session.back")}</a>
        <h2>{h.prompt}</h2>
        <p className="note">{t("sessions.session.meta", { system: h.system, version: h.version, date: date(h.startedAt) })}</p>
      </header>
      {h.messages ? <Conversation id={id} history={h} agent={session.data.agent} canAsk={!open && !h.outcome} /> : null}
      {open ? (
        // Keyed by round, so a new round starts with fresh fields and drawings.
        <RoundView key={h.rounds.length} id={id} round={open} count={h.rounds.length} />
      ) : (
        <>
          {h.rounds.length ? <Summary history={h} /> : null}
          {h.outcome?.result === "kept" ? <KeptView id={id} history={h} /> : <NextStep id={id} view={session.data} />}
        </>
      )}
    </>
  );
}
