import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SIDES, type Side } from "../candidates/ui.ts";
import { CandidateView } from "./CandidateView.tsx";
import { decide, drawingQuery } from "./queries.ts";
import { useScrollLock } from "./scroll-lock.ts";
import { Status } from "../shared/Status.tsx";
import { VERDICTS, type Overlap, type Round, type Verdict } from "./types.ts";

/** The round waiting for a verdict: both candidates side by side, and Pick A, Pick B, Keep current or Retry. */
export function RoundView({ id, round, index, total, overlaps }: { id: string; round: Round; index: number; total: number; overlaps: Overlap[] }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const lock = useScrollLock();
  const [reason, setReason] = useState("");
  const drawings = useQueries({ queries: SIDES.map((side) => drawingQuery(id, index, side)) });
  const passed = (side: Side): boolean => drawings[SIDES.indexOf(side)]?.data?.check.passed === true;
  const verdict = useMutation({
    mutationFn: (v: Verdict) => decide.orThrow({ id, round: index, verdict: v, reason: v === "retry" ? reason : undefined }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["session", id], exact: true }),
  });
  return (
    <section className="round" aria-labelledby="round-h">
      <h3 id="round-h">{t("sessions.round.heading", { count: index + 1, total, prompt: round.prompt })}</h3>
      {overlaps.map((o) => (
        <p key={`${o.round}${o.key}`} data-tone="warn">
          {t("sessions.round.overlap", { round: o.round, key: o.key })}
        </p>
      ))}
      <div className="row">
        <input type="checkbox" id="lock-scroll" checked={lock.isLocked} onChange={(e) => lock.setLocked(e.target.checked)} />
        <label htmlFor="lock-scroll">{t("sessions.round.lock")}</label>
        <span className="note">{t("sessions.round.lockNote")}</span>
      </div>
      <div className="pair">
        {SIDES.map((side) => (
          <CandidateView key={side} id={id} round={round} index={index} side={side} lock={lock} />
        ))}
      </div>
      <section className="card verdict" aria-labelledby="verdict-h">
        <h3 id="verdict-h">{t("sessions.verdict.heading")}</h3>
        <div className="row">
          {VERDICTS.filter((v) => v !== "retry").map((v) => (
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
        <p className="note">
          {t("sessions.verdict.pickNote")} {t("sessions.verdict.keepNote")}
        </p>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            verdict.mutate("retry");
          }}
        >
          <label htmlFor="reason">{t("sessions.verdict.reason")}</label>
          <textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="row">
            <button type="submit" disabled={verdict.isPending}>
              {t("sessions.verdict.retry")}
            </button>
          </div>
          <p className="note">{t("sessions.verdict.retryNote")}</p>
        </form>
        <Status mutation={verdict} />
      </section>
    </section>
  );
}
