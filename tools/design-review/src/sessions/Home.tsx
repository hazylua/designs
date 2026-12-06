import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { homeQuery, start } from "./queries.ts";
import { useDate } from "./format.ts";
import { PromptForm } from "./PromptForm.tsx";
import { Status } from "./Status.tsx";

/** The home screen: a pair file to start a session from, and every session. */
export function Home() {
  const { t } = useTranslation();
  const date = useDate();
  const home = useQuery(homeQuery);
  const [chosen, setChosen] = useState("");
  const begin = useMutation({
    mutationFn: (pair: string) => start.orThrow({ pair }),
    onSuccess: ({ id }) => window.location.assign(`/sessions/${id}`),
  });
  if (!home.data) return <Status query={home} />;
  const usable = home.data.pairs.filter((p) => !p.problems.length);
  const pair = chosen || usable[0]?.name || "";
  return (
    <>
      <PromptForm systems={home.data.systems} agents={home.data.agents} agentsProblem={home.data.agentsProblem} />
      <section className="card" aria-labelledby="start-h">
        <h2 id="start-h">{t("sessions.home.fromPair")}</h2>
        <p className="note">{t("sessions.home.startNote")}</p>
        {usable.length ? (
          <div className="row">
            <label htmlFor="pair">{t("sessions.home.pair")}</label>
            <select id="pair" value={pair} onChange={(e) => setChosen(e.target.value)}>
              {usable.map((p) => (
                <option key={p.name} value={p.name}>
                  {t("sessions.home.pairOption", { name: p.name, prompt: p.prompt })}
                </option>
              ))}
            </select>
            <button type="button" data-primary="" disabled={begin.isPending} onClick={() => begin.mutate(pair)}>
              {t("sessions.home.begin")}
            </button>
          </div>
        ) : (
          <p>{t("sessions.home.noPairs")}</p>
        )}
        {home.data.pairs
          .filter((p) => p.problems.length)
          .map((p) => (
            <p key={p.name} data-tone="bad">
              {t("sessions.home.badPair", { pair: p.name, problems: p.problems.join("; ") })}
            </p>
          ))}
        <Status mutation={begin} />
      </section>
      <section className="card" aria-labelledby="sessions-h">
        <h2 id="sessions-h">{t("sessions.home.sessions")}</h2>
        {home.data.sessions.length ? (
          <ul className="sessions">
            {home.data.sessions.map((s) => (
              <li key={s.id}>
                <a href={`/sessions/${s.id}`}>{s.prompt}</a>
                <span className="note">
                  {t("sessions.home.sessionMeta", {
                    system: s.system,
                    version: s.version,
                    date: date(s.startedAt),
                    count: s.rounds,
                    outcome: t(`sessions.outcome.${s.outcome?.result ?? "open"}`),
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="note">{t("sessions.home.noSessions")}</p>
        )}
      </section>
    </>
  );
}
