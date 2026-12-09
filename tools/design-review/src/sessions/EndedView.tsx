import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { reopen } from "./queries.ts";
import { Status } from "../shared/Status.tsx";
import type { SessionView } from "./types.ts";

/** An ended session, read only: what it changed in the system, its release, the sessions that carry on from it, and
 *  the one way forward, a new session started from it. */
export function EndedView({ id, view }: { id: string; view: SessionView }) {
  const { t } = useTranslation();
  const outcome = view.history.outcome;
  const again = useMutation({
    mutationFn: () => reopen.orThrow({ id }),
    onSuccess: ({ id: next }) => window.location.assign(`/sessions/${next}`),
  });
  if (!outcome) return null;
  return (
    <section className="panel" aria-labelledby="ended-h">
      <header className="panel-head">
        <h3 id="ended-h">{outcome.result === "finished" ? t("sessions.ended.finished") : t("sessions.ended.dropped")}</h3>
      </header>
      <div className="panel-body">
        <p className="note">{t("sessions.ended.readOnly")}</p>
        <div className="group">
          <h4>{t("sessions.ended.summary")}</h4>
          {view.changes.length ? (
            <ul className="stack">
              {view.changes.map((c) => (
                <li key={c.round}>
                  {t("sessions.ended.change", { round: c.round, prompt: c.prompt, side: c.side.toUpperCase(), changes: c.changes.join(", ") })}
                  {c.commit ? <span className="note code"> · {t("sessions.ended.commit", { commit: c.commit })}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p>{outcome.result === "dropped" ? t("sessions.ended.droppedNote") : t("sessions.ended.noChanges")}</p>
          )}
          {outcome.result === "finished" ? (
            <p>
              {outcome.release
                ? t("sessions.ended.released", { version: outcome.release.version, commit: outcome.release.commit })
                : t("sessions.ended.noRelease")}
            </p>
          ) : null}
        </div>
        {view.followedBy.length ? (
          <div className="group">
            <h4>{t("sessions.ended.followedBy")}</h4>
            <ul className="stack">
              {view.followedBy.map((next) => (
                <li key={next}>
                  <a href={`/sessions/${next}`}>{next === (outcome.result === "finished" ? outcome.followUp : null) ? t("sessions.ended.followUp") : next}</a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="row">
          <button type="button" disabled={again.isPending} onClick={() => again.mutate()}>
            {t("sessions.ended.reopen")}
          </button>
          <span className="note">{t("sessions.ended.reopenNote")}</span>
        </div>
        <Status mutation={again} />
      </div>
    </section>
  );
}
