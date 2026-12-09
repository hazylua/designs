import { useTranslation } from "react-i18next";
import { labelOf, SIDES, type Side } from "../candidates/ui.ts";
import { useNumber } from "./format.ts";
import { shown } from "./panel.ts";
import type { History } from "./types.ts";

/** The full view of a session, folded until asked for: every round with what each candidate changes, its verdict,
 *  reason, the commit of its pick and its tweaks; the round waiting for a verdict is marked. */
export function RoundsTable({
  history,
  current,
  candidateChanges,
}: {
  history: History;
  current: number | null;
  candidateChanges: Array<Record<Side, string[]>>;
}) {
  const { t } = useTranslation();
  const number = useNumber();
  return (
    <details className="fold full-view">
      <summary>{t("sessions.quick.full")}</summary>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {(["round", "prompt", "candidates", "verdict", "reason", "commit", "tweaks"] as const).map((k) => (
                <th key={k} scope="col">
                  {t(`sessions.rounds.${k}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.rounds.map((r, i) => (
              <tr key={`${i}${r.prompt}`} aria-current={i === current ? "step" : undefined}>
                <td>{number(i + 1)}</td>
                <td>{r.prompt}</td>
                <td>
                  <ul className="tweaks">
                    {SIDES.map((side) => (
                      <li key={side}>
                        {t("sessions.quick.candidate", {
                          side: side.toUpperCase(),
                          by: r.candidates[side].by,
                          changes: (candidateChanges[i]?.[side] ?? []).join(", "),
                        })}
                      </li>
                    ))}
                  </ul>
                </td>
                <td>
                  {r.verdict
                    ? t(`sessions.verdict.name.${r.verdict}`)
                    : i === current
                      ? t("sessions.rounds.current")
                      : history.outcome
                        ? t("sessions.rounds.undecided")
                        : t("sessions.rounds.waiting")}
                </td>
                <td>{r.reason ?? ""}</td>
                <td className="code">{r.commit ?? ""}</td>
                <td>
                  <ul className="tweaks">
                    {r.tweaks.map((tw) => (
                      <li key={`${tw.candidate}${tw.path}`} className="code">
                        {t("sessions.rounds.tweak", {
                          candidate: tw.candidate.toUpperCase(),
                          path: labelOf(r.candidates[tw.candidate], tw.path),
                          from: shown(tw.from),
                          to: shown(tw.to),
                        })}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
