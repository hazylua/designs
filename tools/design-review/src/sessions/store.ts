// History files, one per session, in the tool's history/ folder. Local and not committed.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { toolDir } from "../shared/repo.ts";
import { err, ok, type Result } from "../shared/result.ts";
import { summaryOf } from "./rules.ts";
import type { History, SessionError, SessionSummary } from "./types.ts";

export const historyDir = join(toolDir, "history");
export const SESSION_ID = /^[\w-]+$/;

const fileOf = (id: string): string => join(historyDir, `${id}.json`);
export const sessionExists = (id: string): boolean => SESSION_ID.test(id) && existsSync(fileOf(id));

// A history written before sessions had their rounds up front lacks `follows` and `messages`: it is not read.
const isCurrent = (h: unknown): h is History => typeof h === "object" && h !== null && "follows" in h && Array.isArray((h as History).messages);

export function readHistory(id: string): Result<History, SessionError> {
  if (!sessionExists(id)) return err({ code: "not-a-session", id });
  const h: unknown = JSON.parse(readFileSync(fileOf(id), "utf8"));
  // Sessions from before references were kept have none.
  return isCurrent(h) ? ok({ ...h, references: h.references ?? [] }) : err({ code: "not-a-session", id });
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

/** Every session, newest first. A file that is not a history of this form is left out. */
export function listSessions(): SessionSummary[] {
  if (!existsSync(historyDir)) return [];
  return readdirSync(historyDir)
    .filter((f) => /^[\w-]+\.json$/.test(f))
    .flatMap((f) => {
      const id = f.slice(0, -5);
      try {
        const h: unknown = JSON.parse(readFileSync(fileOf(id), "utf8"));
        return isCurrent(h) ? [summaryOf(id, h)] : [];
      } catch {
        return [];
      }
    })
    .toSorted((a, b) => b.startedAt.localeCompare(a.startedAt));
}
