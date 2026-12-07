// The chat's references, kept in the tool's history/ folder beside the sessions: local and not committed. In a folder
// of its own, so it is never read as a session.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { toolDir } from "../shared/repo.ts";
import { VIEW_KINDS, type ViewRef } from "./types.ts";

export const referencesFile = join(toolDir, "history", "chat", "references.json");

const isRef = (x: unknown): x is ViewRef =>
  typeof x === "object" &&
  x !== null &&
  typeof (x as ViewRef).system === "string" &&
  typeof (x as ViewRef).name === "string" &&
  (VIEW_KINDS as readonly string[]).includes((x as ViewRef).kind);

/** The chat's references, in the order they were added; none when the file is missing or not readable. */
export function readReferences(): ViewRef[] {
  if (!existsSync(referencesFile)) return [];
  try {
    const raw: unknown = JSON.parse(readFileSync(referencesFile, "utf8"));
    return Array.isArray(raw) ? raw.filter(isRef) : [];
  } catch {
    return [];
  }
}

export function writeReferences(refs: readonly ViewRef[]): void {
  mkdirSync(dirname(referencesFile), { recursive: true });
  writeFileSync(referencesFile, JSON.stringify(refs, null, 2) + "\n");
}
