import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChatLines } from "./ChatLines.tsx";
import { EndedView } from "./EndedView.tsx";
import { useDate } from "./format.ts";
import { FinishView } from "./FinishView.tsx";
import { sessionQuery } from "./queries.ts";
import { QuickSummary } from "./QuickSummary.tsx";
import { RoundsTable } from "./RoundsTable.tsx";
import { RoundView } from "./RoundView.tsx";
import { Status } from "../shared/Status.tsx";

/** One session: while its rounds are made, the chat; then the round waiting for a verdict, every round, and
 *  finishing; once ended, a read-only summary of what it changed, and its rounds. */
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
      <header className="page-head">
        <a className="back" href="/">
          {t("sessions.session.back")}
        </a>
        <h2>{h.title ?? h.prompt}</h2>
        <p className="note">
          {t("sessions.session.meta", { system: h.system, version: h.version, date: date(h.startedAt) })}
          {h.follows ? (
            <>
              {" · "}
              <a href={`/sessions/${h.follows}`}>{t("sessions.session.follows")}</a>
            </>
          ) : null}
        </p>
        <QuickSummary view={view} />
      </header>
      {view.state === "generating" ? (
        <section className="panel conversation" aria-labelledby="chat-h">
          <header className="panel-head">
            <h3 id="chat-h">{t("sessions.session.generating")}</h3>
          </header>
          <div className="panel-body">
            <ChatLines id={id} messages={h.messages} request={h.request} agent={view.agent} seen={view.seen} />
          </div>
        </section>
      ) : null}
      {round && current !== null ? (
        // Keyed by round, so the next round starts with fresh fields and drawings.
        <RoundView key={current} id={id} round={round} index={current} total={h.rounds.length} overlaps={view.overlaps} />
      ) : null}
      {outcome ? <EndedView id={id} view={view} /> : null}
      {h.rounds.length ? <RoundsTable history={h} current={current} candidateChanges={view.candidateChanges} /> : null}
      {!outcome && view.state === "decided" ? (
        <section className="panel" aria-labelledby="finish-h">
          <header className="panel-head">
            <h3 id="finish-h">{t("sessions.finish.heading")}</h3>
          </header>
          <div className="panel-body">
            <FinishView key={`${view.release?.version}${view.release?.entry}`} id={id} view={view} />
          </div>
        </section>
      ) : null}
      {!outcome && view.state === "reviewing" ? (
        <details className="fold">
          <summary>{t("sessions.finish.early")}</summary>
          <FinishView key={`${view.release?.version}${view.release?.entry}`} id={id} view={view} />
        </details>
      ) : null}
    </>
  );
}
