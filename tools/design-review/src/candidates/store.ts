// Pair files in the tool's pairs/ folder.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { err, ok, type Result } from "../shared/result.ts";
import { issuesOf } from "../shared/issues.ts";
import { toolDir } from "../shared/repo.ts";
import { pairSchema, type Pair } from "./types.ts";

export const pairsDir = join(toolDir, "pairs");
const PAIR_FILE = /^[\w-]+\.json$/;

/** The pair files in pairs/, by name. */
export const pairNames = (): string[] =>
  existsSync(pairsDir)
    ? readdirSync(pairsDir)
        .filter((f) => PAIR_FILE.test(f))
        .toSorted()
    : [];

/** A pair file from pairs/, checked for shape; the error lists every problem. */
export function readPair(name: string): Result<Pair, string> {
  if (!PAIR_FILE.test(name)) return err(`${name} is not a pair file name`);
  const file = join(pairsDir, name);
  if (!existsSync(file)) return err(`pairs/${name} does not exist`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return err(`pairs/${name} is not JSON: ${(e as Error).message}`);
  }
  const parsed = pairSchema.safeParse(raw);
  return parsed.success ? ok(parsed.data) : err(`pairs/${name}: ${issuesOf(parsed.error).join("; ")}`);
}
