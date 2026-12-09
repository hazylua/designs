import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AgentListing } from "../agents/ui.ts";
import { ReferenceTray } from "../gallery/ui.ts";
import { CopyMcpSettings } from "./CopyMcpSettings.tsx";
import { startFromPrompt } from "./queries.ts";
import { Status } from "../shared/Status.tsx";

const ANY = "";

/** Asks for a session in words, answered by a configured agent or any agent connected over MCP. The request shows in
 *  the chat above while the agent makes the rounds. */
export function PromptForm({ systems, agents, agentsProblem }: { systems: string[]; agents: AgentListing[]; agentsProblem: string | null }) {
  const { t } = useTranslation();
  const [system, setSystem] = useState(systems[0] ?? "");
  const [prompt, setPrompt] = useState("");
  const [agent, setAgent] = useState(agents[0]?.name ?? ANY);
  const client = useQueryClient();
  const begin = useMutation({
    mutationFn: () => startFromPrompt.orThrow({ system, prompt, agent: agent === ANY ? null : agent }),
    onSuccess: () => {
      setPrompt("");
      return client.invalidateQueries({ queryKey: ["home"] });
    },
  });
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        begin.mutate();
      }}
    >
      <label htmlFor="prompt">{t("sessions.home.prompt")}</label>
      <textarea id="prompt" rows={3} value={prompt} required onChange={(e) => setPrompt(e.target.value)} />
      <div className="composer-bar">
        <div className="row">
          <label htmlFor="system">{t("sessions.home.system")}</label>
          <select id="system" value={system} onChange={(e) => setSystem(e.target.value)}>
            {systems.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <label htmlFor="agent">{t("sessions.home.agent")}</label>
          <select id="agent" value={agent} onChange={(e) => setAgent(e.target.value)}>
            {agents.map((a) => (
              <option key={a.name} value={a.name}>
                {t("sessions.home.agentOption", { label: a.label, command: a.command })}
              </option>
            ))}
            <option value={ANY}>{t("sessions.home.anyAgent")}</option>
          </select>
        </div>
        <button type="submit" data-primary="" disabled={begin.isPending || !prompt.trim()}>
          {t("sessions.home.send")}
        </button>
      </div>
      <ReferenceTray on="chat" />
      {agentsProblem ? <p data-tone="bad">{t("sessions.home.agentsProblem", { problem: agentsProblem })}</p> : null}
      <Status mutation={begin} />
      <p className="note footnote">{t("sessions.home.chatNote")}</p>
      <div className="row">
        <CopyMcpSettings />
      </div>
    </form>
  );
}
