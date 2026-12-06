import { useTranslation } from "react-i18next";
import { labelOf } from "../candidates/ui.ts";
import { useNumber } from "./format.ts";
import { shown } from "./panel.ts";
import type { History } from "./types.ts";

/** Every closed round: its verdict, reason and tweaks. */
export function Summary({ history }: { history: History }) {
  const { t } = useTranslation();
  const number = useNumber();
  const closed = history.rounds.filter((r) => r.verdict);
  return (
    <section className="card" aria-labelledby="summary-h">
      <h3 id="summary-h">{t("sessions.summary.heading")}</h3>
      {closed.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {(["round", "prompt", "verdict", "reason", "tweaks"] as const).map((k) => (
                  <th key={k} scope="col">
                    {t(`sessions.summary.${k}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {closed.map((r, i) => (
                <tr key={r.openedAt}>
                  <td>{number(i + 1)}</td>
                  <td>{r.prompt}</td>
                  <td>{r.verdict ? t(`sessions.verdict.name.${r.verdict}`) : null}</td>
                  <td>{r.reason ?? ""}</td>
                  <td>
                    <ul className="tweaks">
                      {r.tweaks.map((tw) => (
                        <li key={`${tw.candidate}${tw.path}`} className="code">
                          {t("sessions.summary.tweak", {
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
      ) : (
        <p className="note">{t("sessions.summary.none")}</p>
      )}
    </section>
  );
}
