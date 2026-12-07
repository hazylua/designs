// Starting an agent for a session's request, and knowing which runs are going. One run per request: the agent reads
// the session, proposes a pair and exits; the next request starts it again, so a run never waits on the person.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repoDir } from "../shared/repo.ts";
import { err, ok, type Result } from "../shared/result.ts";
import { argsFor, instructionsFor, quoteForCmd, tailOf } from "./rules.ts";
import { readAgents } from "./store.ts";
import type { AgentListing } from "./types.ts";

const RUN_LIMIT_MS = 15 * 60 * 1000; // a run that has not finished by then is stopped
const running = new Map<string, string>(); // session -> agent name

export const isRunning = (session: string): boolean => running.has(session);

export function listAgents(): Result<AgentListing[], string> {
  const agents = readAgents();
  return agents.ok ? ok(Object.entries(agents.value).map(([name, a]) => ({ name, label: a.label, command: a.command }))) : agents;
}

export const labelOf = (name: string): string => {
  const agents = readAgents();
  return (agents.ok && agents.value[name]?.label) || name;
};

/**
 * Starts agent `name` on a session's request. `onEnd` gets null when the run ended normally, or why it did not:
 * the agent could not start, exited with an error, or ran past the limit. The app gives the request back then.
 */
export function runAgent(name: string, session: string, mcpUrl: string, onEnd: (failure: string | null) => void): Result<true, string> {
  if (running.has(session)) return err(`an agent is already working on ${session}`);
  const agents = readAgents();
  if (!agents.ok) return agents;
  const agent = agents.value[name];
  if (!agent) return err(`no agent named ${name}`);

  const dir = mkdtempSync(join(tmpdir(), "design-review-agent-"));
  const mcpConfig = join(dir, "mcp.json");
  writeFileSync(mcpConfig, JSON.stringify({ mcpServers: { "design-review": { type: "http", url: mcpUrl } } }, null, 2));
  const instructions = instructionsFor(session);
  const args = argsFor(agent, { session, mcpUrl, mcpConfig, instructions });
  const onWindows = process.platform === "win32";
  const child = spawn(onWindows ? quoteForCmd(agent.command) : agent.command, onWindows ? args.map(quoteForCmd) : args, {
    cwd: repoDir,
    shell: onWindows,
    stdio: [agent.stdin ? "pipe" : "ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  running.set(session, name);
  let output = "";
  const keep = (chunk: Buffer) => {
    output = (output + chunk.toString("utf8")).slice(-20_000);
  };
  child.stdout?.on("data", keep);
  child.stderr?.on("data", keep);
  if (agent.stdin) child.stdin?.end(instructions);
  const limit = setTimeout(() => child.kill(), RUN_LIMIT_MS);
  let ended = false;
  const end = (failure: string | null) => {
    if (ended) return;
    ended = true;
    clearTimeout(limit);
    running.delete(session);
    rmSync(dir, { recursive: true, force: true });
    onEnd(failure);
  };
  child.on("error", (e) => end(`${agent.label} could not start (${agent.command}): ${e.message}`));
  child.on("close", (code, signal) => {
    if (code === 0) return end(null);
    const said = tailOf(output);
    end(`${agent.label} stopped ${signal ? `(${signal})` : `with exit code ${code}`}${said ? `: ${said}` : ""}`);
  });
  return ok(true);
}
