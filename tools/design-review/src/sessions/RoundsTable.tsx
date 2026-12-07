import { useTranslation } from "react-i18next";
import { labelOf } from "../candidates/ui.ts";
import { useNumber } from "./format.ts";
import { shown } from "./panel.ts";
import type { History } from "./types.ts";

/** Every round of a session: its verdict, reason, the commit of its pick and its tweaks; the round waiting for a
 *  verdict is marked. */
export function RoundsTable({ history, current }: { history: History; current: number | null }) {
  const { t } = useTranslation();
  const number = useNumber();
  return (
    <section className="card" aria-labelledby="rounds-h">
      <h3 id="rounds-h">{t("sessions.rounds.heading")}</h3>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {(["round", "prompt", "verdict", "reason", "commit", "tweaks"] as const).map((k) => (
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
                <td>{r.verdict ? t(`sessions.verdict.name.${r.verdict}`) : i === current ? t("sessions.rounds.current") : t("sessions.rounds.waiting")}</td>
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
    </section>
  );
}
