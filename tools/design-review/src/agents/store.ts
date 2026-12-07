// Which agents the app can start: the presets, and those in a local config file, agents.json beside the app (or the
// file DESIGN_REVIEW_AGENTS names, relative to the app). The file is the reader's own and is not committed; agents.example.json shows its
// shape. A name in the file replaces the preset of the same name.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { issuesOf } from "../shared/issues.ts";
import { toolDir } from "../shared/repo.ts";
import { err, ok, type Result } from "../shared/result.ts";
import { PRESETS } from "./rules.ts";
import { agentsFileSchema, type AgentCommand } from "./types.ts";

export const agentsFile = (): string => resolve(toolDir, process.env["DESIGN_REVIEW_AGENTS"] ?? "agents.json");

/** Every agent by name; an error when the config file exists but is not valid. Read on each call, so an edit to the
 *  file applies without restarting the app. */
export function readAgents(): Result<Record<string, AgentCommand>, string> {
  const file = agentsFile();
  if (!existsSync(file)) return process.env["DESIGN_REVIEW_AGENTS"] ? err(`${file}, named by DESIGN_REVIEW_AGENTS, does not exist`) : ok({ ...PRESETS });
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return err(`${file} is not JSON: ${(e as Error).message}`);
  }
  const parsed = agentsFileSchema.safeParse(raw);
  return parsed.success ? ok({ ...PRESETS, ...parsed.data.agents }) : err(`${file}: ${issuesOf(parsed.error).join("; ")}`);
}
