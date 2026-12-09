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
      <div className="round-head">
        <h3 id="round-h">{t("sessions.round.heading", { count: index + 1, total, prompt: round.prompt })}</h3>
        <div className="row">
          <input type="checkbox" id="lock-scroll" aria-describedby="lock-note" checked={lock.isLocked} onChange={(e) => lock.setLocked(e.target.checked)} />
          <label htmlFor="lock-scroll">{t("sessions.round.lock")}</label>
          <span className="note small" id="lock-note">
            {t("sessions.round.lockNote")}
          </span>
        </div>
      </div>
      {overlaps.map((o) => (
        <p key={`${o.round}${o.key}`} data-tone="warn">
          {t("sessions.round.overlap", { round: o.round, key: o.key })}
        </p>
      ))}
      <div className="pair">
        {SIDES.map((side) => (
          <CandidateView key={side} id={id} round={round} index={index} side={side} lock={lock} />
        ))}
      </div>
      <p className="note small">
        {t("sessions.verdict.pickNote")} {t("sessions.verdict.keepNote")} {t("sessions.verdict.retryNote")}
      </p>
      {/* A band held at the bottom of the window while the round is on screen, so the verdict is always in reach. */}
      <section className="verdict" aria-labelledby="verdict-h">
        <div className="verdict-bar">
          <div className="row">
            <h3 id="verdict-h">{t("sessions.verdict.heading")}</h3>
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
          <form
            className="row retry"
            onSubmit={(e) => {
              e.preventDefault();
              verdict.mutate("retry");
            }}
          >
            <label htmlFor="reason">{t("sessions.verdict.reason")}</label>
            <input id="reason" type="text" autoComplete="off" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button type="submit" disabled={verdict.isPending}>
              {t("sessions.verdict.retry")}
            </button>
          </form>
        </div>
        <Status mutation={verdict} />
      </section>
    </section>
  );
}
