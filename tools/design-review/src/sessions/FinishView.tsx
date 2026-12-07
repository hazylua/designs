import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { drop, finish } from "./queries.ts";
import { Status } from "../shared/Status.tsx";
import type { SessionView } from "./types.ts";

/** Finishing a session: its release when it committed picks (the version and CHANGELOG entry, both editable), and
 *  the follow-up its retried rounds go into. Dropping is offered while nothing is committed. */
export function FinishView({ id, view }: { id: string; view: SessionView }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const release = view.release;
  const [version, setVersion] = useState(release?.version ?? "");
  const [entry, setEntry] = useState(release?.entry ?? "");
  const refresh = () => client.invalidateQueries({ queryKey: ["session", id], exact: true });
  const finished = useMutation({
    mutationFn: () => finish.orThrow({ id, release: release?.canRelease ? { version, entry } : undefined }),
    onSuccess: refresh,
  });
  const dropped = useMutation({ mutationFn: () => drop.orThrow({ id }), onSuccess: refresh });
  const releases = release?.canRelease === true;
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        finished.mutate();
      }}
    >
      {view.state === "reviewing" ? <p className="note">{t("sessions.finish.earlyNote")}</p> : null}
      {!release ? <p>{t("sessions.finish.noPicks")}</p> : releases ? <p>{t("sessions.finish.release")}</p> : <p>{t("sessions.finish.noReleaseTool")}</p>}
      {releases ? (
        <>
          <label htmlFor="version">{t("sessions.finish.version", { from: release.from })}</label>
          <input id="version" value={version} onChange={(e) => setVersion(e.target.value)} />
          <label htmlFor="entry">{t("sessions.finish.entry")}</label>
          <textarea id="entry" rows={8} value={entry} onChange={(e) => setEntry(e.target.value)} />
        </>
      ) : null}
      {view.retried ? <p>{t("sessions.finish.retried", { count: view.retried })}</p> : null}
      <div className="row">
        <button type="submit" data-primary="" disabled={finished.isPending}>
          {releases ? t("sessions.finish.releaseAndFinish") : t("sessions.finish.finish")}
        </button>
        {!release ? (
          <button type="button" disabled={dropped.isPending} onClick={() => dropped.mutate()}>
            {t("sessions.finish.drop")}
          </button>
        ) : null}
      </div>
      <Status mutation={finished} />
      <Status mutation={dropped} />
    </form>
  );
}
