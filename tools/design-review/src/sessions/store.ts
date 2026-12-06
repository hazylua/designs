// History files, one per session, in the tool's history/ folder. Local and not committed.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { toolDir } from "../shared/repo.ts";
import { err, ok, type Result } from "../shared/result.ts";
import type { History, SessionError, SessionSummary } from "./types.ts";

export const historyDir = join(toolDir, "history");
export const SESSION_ID = /^[\w-]+$/;

const fileOf = (id: string): string => join(historyDir, `${id}.json`);
export const sessionExists = (id: string): boolean => SESSION_ID.test(id) && existsSync(fileOf(id));

export function readHistory(id: string): Result<History, SessionError> {
  if (!sessionExists(id)) return err({ code: "not-a-session", id });
  return ok(JSON.parse(readFileSync(fileOf(id), "utf8")) as History);
}

export function writeHistory(id: string, history: History): void {
  mkdirSync(historyDir, { recursive: true });
  writeFileSync(fileOf(id), JSON.stringify(history, null, 2) + "\n");
}

/** Every session's id. */
export const listSessionIds = (): string[] =>
  existsSync(historyDir)
    ? readdirSync(historyDir)
        .filter((f) => /^[\w-]+\.json$/.test(f))
        .map((f) => f.slice(0, -5))
    : [];

/** Every session, newest first. A file that is not a history is left out. */
export function listSessions(): SessionSummary[] {
  if (!existsSync(historyDir)) return [];
  return readdirSync(historyDir)
    .filter((f) => /^[\w-]+\.json$/.test(f))
    .flatMap((f) => {
      const id = f.slice(0, -5);
      try {
        const h = JSON.parse(readFileSync(fileOf(id), "utf8")) as History;
        return [{ id, prompt: h.prompt, system: h.system, version: h.version, startedAt: h.startedAt, rounds: h.rounds.length, outcome: h.outcome }];
      } catch {
        return [];
      }
    })
    .toSorted((a, b) => b.startedAt.localeCompare(a.startedAt));
}
