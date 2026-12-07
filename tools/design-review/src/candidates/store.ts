// Plan files in the tool's plans/ folder: sessions written by hand, data only.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { err, ok, type Result } from "../shared/result.ts";
import { issuesOf } from "../shared/issues.ts";
import { toolDir } from "../shared/repo.ts";
import { planSchema, type Plan } from "./types.ts";

export const plansDir = join(toolDir, "plans");
export const PLAN_FILE = /^[\w-]+\.json$/;

/** The plan files in plans/, by name. */
export const planNames = (): string[] =>
  existsSync(plansDir)
    ? readdirSync(plansDir)
        .filter((f) => PLAN_FILE.test(f))
        .toSorted()
    : [];

/** A plan file from plans/, checked for shape; the error lists every problem. */
export function readPlan(name: string): Result<Plan, string> {
  if (!PLAN_FILE.test(name)) return err(`${name} is not a plan file name`);
  const file = join(plansDir, name);
  if (!existsSync(file)) return err(`plans/${name} does not exist`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return err(`plans/${name} is not JSON: ${(e as Error).message}`);
  }
  const parsed = planSchema.safeParse(raw);
  return parsed.success ? ok(parsed.data) : err(`plans/${name}: ${issuesOf(parsed.error).join("; ")}`);
}
