import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { commit, statusQuery } from "./queries.ts";
import { Status } from "./Status.tsx";
import type { History } from "./types.ts";

/** A kept session: what it wrote, the check on it, and the commit. */
export function KeptView({ id, history }: { id: string; history: History }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const outcome = history.outcome?.result === "kept" ? history.outcome : null;
  const status = useQuery({ ...statusQuery(id), enabled: Boolean(outcome && !outcome.commit) });
  const [message, setMessage] = useState(history.prompt);
  const done = useMutation({
    mutationFn: () => commit.orThrow({ id, files: status.data?.files ?? [], message }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["session", id] }),
  });
  if (outcome?.commit)
    return (
      <section className="card" aria-labelledby="kept-h">
        <h3 id="kept-h">{t("sessions.kept.heading")}</h3>
        <p>{t("sessions.kept.committed", { commit: outcome.commit, branch: outcome.branch ?? "" })}</p>
      </section>
    );
  const s = status.data;
  return (
    <section className="card" aria-labelledby="kept-h">
      <h3 id="kept-h">{t("sessions.kept.heading")}</h3>
      <p>{t("sessions.kept.written")}</p>
      {s ? (
        <div>
          <h4>{t("sessions.kept.files")}</h4>
          <ul className="code">
            {s.files.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {s.releaseUnchanged ? <p data-tone="warn">{t("sessions.kept.release")}</p> : null}
          {s.problems.length ? <p data-tone="bad">{t("sessions.kept.blocked", { count: s.problems.length })}</p> : null}
          {s.problems.length ? (
            <ul className="problems">
              {s.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <Status query={status} />
      )}
      <label htmlFor="commit-message">{t("sessions.kept.message")}</label>
      <textarea id="commit-message" rows={3} className="code" value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="row">
        <button type="button" onClick={() => void status.refetch()}>
          {t("sessions.kept.refresh")}
        </button>
        <button type="button" data-primary="" disabled={!s?.files.length || Boolean(s.problems.length) || done.isPending} onClick={() => done.mutate()}>
          {t("sessions.kept.commit")}
        </button>
      </div>
      <Status mutation={done} />
    </section>
  );
}
