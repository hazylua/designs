import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChatLines } from "./ChatLines.tsx";
import { useDate } from "./format.ts";
import { FinishView } from "./FinishView.tsx";
import { sessionQuery } from "./queries.ts";
import { RoundsTable } from "./RoundsTable.tsx";
import { RoundView } from "./RoundView.tsx";
import { Status } from "./Status.tsx";

/** One session: while its rounds are made, the chat; then the round waiting for a verdict, every round, and
 *  finishing; once ended, how it ended. */
export function SessionScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const date = useDate();
  const session = useQuery(sessionQuery(id));
  if (!session.data) return <Status query={session} />;
  const view = session.data;
  const { history: h, current } = view;
  const outcome = h.outcome;
  const round = current === null ? null : h.rounds[current];
  return (
    <>
      <header className="session-head">
        <a href="/">{t("sessions.session.back")}</a>
        <h2>{h.title ?? h.prompt}</h2>
        <p className="note">{t("sessions.session.meta", { system: h.system, version: h.version, date: date(h.startedAt) })}</p>
        {h.follows ? (
          <p className="note">
            <a href={`/sessions/${h.follows}`}>{t("sessions.session.follows")}</a>
          </p>
        ) : null}
      </header>
      {view.state === "generating" ? (
        <section className="card conversation" aria-labelledby="chat-h">
          <h3 id="chat-h">{t("sessions.session.generating")}</h3>
          <ChatLines id={id} messages={h.messages} request={h.request} agent={view.agent} seen={view.seen} />
        </section>
      ) : null}
      {round && current !== null ? (
        // Keyed by round, so the next round starts with fresh fields and drawings.
        <RoundView key={current} id={id} round={round} index={current} total={h.rounds.length} overlaps={view.overlaps} />
      ) : null}
      {h.rounds.length ? <RoundsTable history={h} current={current} /> : null}
      {!outcome && view.state === "decided" ? (
        <section className="card" aria-labelledby="finish-h">
          <h3 id="finish-h">{t("sessions.finish.heading")}</h3>
          <FinishView key={`${view.release?.version}${view.release?.entry}`} id={id} view={view} />
        </section>
      ) : null}
      {!outcome && view.state === "reviewing" ? (
        <details className="card">
          <summary>{t("sessions.finish.early")}</summary>
          <FinishView key={`${view.release?.version}${view.release?.entry}`} id={id} view={view} />
        </details>
      ) : null}
      {outcome?.result === "finished" ? (
        <section className="card" aria-labelledby="ended-h">
          <h3 id="ended-h">{t("sessions.ended.finished")}</h3>
          <p>
            {outcome.release
              ? t("sessions.ended.released", { version: outcome.release.version, commit: outcome.release.commit })
              : t("sessions.ended.noRelease")}
          </p>
          {outcome.followUp ? (
            <p>
              <a href={`/sessions/${outcome.followUp}`}>{t("sessions.ended.followUp")}</a>
            </p>
          ) : null}
        </section>
      ) : null}
      {outcome?.result === "dropped" ? (
        <section className="card" aria-labelledby="ended-h">
          <h3 id="ended-h">{t("sessions.ended.dropped")}</h3>
          <p className="note">{t("sessions.ended.droppedNote")}</p>
        </section>
      ) : null}
    </>
  );
}
