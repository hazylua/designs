import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { addRound, drop, keep } from "./queries.ts";
import { Status } from "./Status.tsx";
import type { SessionView } from "./types.ts";

/** After a round: another pair, keep, or drop. Once dropped, says so. */
export function NextStep({ id, view }: { id: string; view: SessionView }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [chosen, setChosen] = useState("");
  const refresh = () => client.invalidateQueries({ queryKey: ["session", id] });
  const next = useMutation({ mutationFn: (pair: string) => addRound.orThrow({ id, pair }), onSuccess: refresh });
  const end = useMutation({
    mutationFn: async (how: "keep" | "drop"): Promise<unknown> => (how === "keep" ? keep.orThrow({ id }) : drop.orThrow({ id })),
    onSuccess: refresh,
  });

  if (view.history.outcome?.result === "dropped")
    return (
      <section className="card" aria-labelledby="dropped-h">
        <h3 id="dropped-h">{t("sessions.dropped.heading")}</h3>
        <p>{t("sessions.dropped.note")}</p>
      </section>
    );
  const pair = chosen || view.pairs[0]?.name || "";
  const busy = next.isPending || end.isPending;
  return (
    <section className="card" aria-labelledby="next-h">
      <h3 id="next-h">{t("sessions.next.heading")}</h3>
      <p className="note">{t("sessions.next.note")}</p>
      <p className="note">{t("sessions.next.waiting")}</p>
      <div className="row">
        <label htmlFor="next-pair">{t("sessions.home.pair")}</label>
        <select id="next-pair" value={pair} onChange={(e) => setChosen(e.target.value)}>
          {view.pairs.map((p) => (
            <option key={p.name} value={p.name}>
              {t("sessions.home.pairOption", { name: p.name, prompt: p.prompt })}
            </option>
          ))}
        </select>
        <button type="button" data-primary="" disabled={busy || !pair} onClick={() => next.mutate(pair)}>
          {t("sessions.next.round")}
        </button>
      </div>
      <p className="note">{view.hasKept ? t("sessions.next.keepNote") : t("sessions.next.nothingKept")}</p>
      <div className="row">
        <button type="button" disabled={busy || !view.hasKept} onClick={() => end.mutate("keep")}>
          {t("sessions.next.keep")}
        </button>
        <button type="button" disabled={busy} onClick={() => end.mutate("drop")}>
          {t("sessions.next.drop")}
        </button>
      </div>
      <Status mutation={next} />
      <Status mutation={end} />
    </section>
  );
}
