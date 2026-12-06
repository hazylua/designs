import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SIDES, type Side } from "../candidates/ui.ts";
import { CandidateView } from "./CandidateView.tsx";
import { decide, drawingQuery } from "./queries.ts";
import { useScrollLock } from "./scroll-lock.ts";
import { Status } from "./Status.tsx";
import { VERDICTS, type Round, type Verdict } from "./types.ts";

/** The open round: both candidates side by side, and the verdict. */
export function RoundView({ id, round, count }: { id: string; round: Round; count: number }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const lock = useScrollLock();
  const [reason, setReason] = useState("");
  const drawings = useQueries({ queries: SIDES.map((side) => drawingQuery(id, side, round.openedAt)) });
  const passed = (side: Side): boolean => drawings[SIDES.indexOf(side)]?.data?.check.passed === true;
  const verdict = useMutation({
    mutationFn: (v: Verdict) => decide.orThrow({ id, verdict: v, reason }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["session", id] }),
  });
  return (
    <section className="round" aria-labelledby="round-h">
      <h3 id="round-h">{t("sessions.round.heading", { count, prompt: round.prompt })}</h3>
      <p className="note code">{round.pair ? t("sessions.round.pair", { pair: round.pair }) : t("sessions.round.proposed")}</p>
      <div className="row">
        <input type="checkbox" id="lock-scroll" checked={lock.isLocked} onChange={(e) => lock.setLocked(e.target.checked)} />
        <label htmlFor="lock-scroll">{t("sessions.round.lock")}</label>
        <span className="note">{t("sessions.round.lockNote")}</span>
      </div>
      <div className="pair">
        {SIDES.map((side) => (
          <CandidateView key={side} id={id} round={round} side={side} lock={lock} />
        ))}
      </div>
      <section className="card verdict" aria-labelledby="verdict-h">
        <h3 id="verdict-h">{t("sessions.verdict.heading")}</h3>
        <label htmlFor="reason">{t("sessions.verdict.reason")}</label>
        <textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="row">
          {VERDICTS.map((v) => (
            <button
              key={v}
              type="button"
              data-primary={v === "a" || v === "b" ? "" : undefined}
              disabled={verdict.isPending || ((v === "a" || v === "b") && !passed(v))}
              onClick={() => verdict.mutate(v)}
            >
              {t(`sessions.verdict.${v}`)}
            </button>
          ))}
        </div>
        <p className="note">{t("sessions.verdict.retryNote")}</p>
        <Status mutation={verdict} />
      </section>
    </section>
  );
}
