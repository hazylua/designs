import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { repoDir } from "../shared/repo.ts";
import { issuesOf } from "../shared/issues.ts";
import { candidateSchema, changedKeys, merge, planNames, planSchema, panelValues, readPlan, screensOf, withSystemVersion, type Pair } from "./index.ts";

const pair = {
  prompt: "Rounder controls",
  candidates: {
    a: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 2, unit: "px" } }] },
    b: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 6, unit: "px" } }] },
  },
};
const plan = { system: "self", title: "Corners", prompt: "Softer controls", rounds: [pair] };

describe("plans", () => {
  test("every plan file in plans/ has the plan's shape", () => {
    expect(planNames().length).toBeGreaterThan(0);
    for (const name of planNames()) expect({ name, read: readPlan(name) }).toMatchObject({ name, read: { ok: true } });
  });

  test("a well-formed plan has no problems", () => {
    expect(planSchema.safeParse(plan).success).toBe(true);
  });

  test("names each problem of a malformed plan by where it is", () => {
    const parsed = planSchema.safeParse({
      system: "No Such",
      title: "",
      prompt: "x",
      rounds: [{ prompt: "", candidates: { a: { by: "hand", files: { "STYLES.md": {} } } } }],
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const problems = issuesOf(parsed.error);
    expect(problems.some((p) => p.startsWith("system"))).toBe(true);
    expect(problems.some((p) => p.startsWith("title"))).toBe(true);
    expect(problems.some((p) => p.startsWith("rounds.0.prompt") || p.startsWith("rounds › 0 › prompt") || p.includes("prompt"))).toBe(true);
    expect(problems.some((p) => p.includes("candidates"))).toBe(true);
  });

  test("a plan has at least one round", () => {
    expect(planSchema.safeParse({ ...plan, rounds: [] }).success).toBe(false);
  });

  test("a candidate that changes nothing, or a file it cannot change, is refused", () => {
    expect(candidateSchema.safeParse({ by: "hand" }).success).toBe(false);
    expect(candidateSchema.safeParse({ by: "hand", files: { "examples/x.resolved.json": {} } }).success).toBe(false);
  });

  test("reading a plan that does not exist says so", () => {
    expect(readPlan("nope.json")).toEqual({ ok: false, error: "plans/nope.json does not exist" });
    expect(readPlan("../x.json").ok).toBe(false);
  });
});

describe("candidates", () => {
  test("what a candidate changes is keyed by token and by file", () => {
    expect(changedKeys({ files: { "components/chip.json": {} }, tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: 1 }] })).toEqual([
      "tokens.json#size-radius-ctl",
      "components/chip.json",
    ]);
  });

  test("a screen candidate gives an interface whole", () => {
    const read = readPlan("alert-screen.json");
    if (!read.ok) throw new Error(read.error);
    expect(screensOf(read.value.rounds[0]?.candidates.a ?? {})).toEqual(["alert-screen"]);
    expect(screensOf({ tokens: [] } as never)).toEqual([]);
  });

  test("later changes replace earlier ones, file by file and token by token", () => {
    const merged = merge(
      { files: { "components/a.json": { v: 1 } }, tokens: [{ file: "t.json", token: "x", $value: 1 }] },
      {
        files: { "components/a.json": { v: 2 } },
        tokens: [
          { file: "t.json", token: "x", $value: 2 },
          { file: "t.json", token: "y", $value: 3 },
        ],
      },
    );
    expect(merged).toEqual({
      files: { "components/a.json": { v: 2 } },
      tokens: [
        { file: "t.json", token: "x", $value: 2 },
        { file: "t.json", token: "y", $value: 3 },
      ],
    });
    expect(merge()).toEqual({ files: {}, tokens: [] });
  });

  test("the panel shows the values that differ from the base, without descriptions", () => {
    const chip = JSON.parse(readFileSync(join(repoDir, "systems", "self", "components", "chip.json"), "utf8"));
    const changed = structuredClone(chip);
    changed.base.container["padding-inline"] = 12;
    changed.description = "Other words.";
    const values = panelValues({ by: "hand", files: { "components/chip.json": changed } }, (path) => (path === "components/chip.json" ? chip : undefined));
    expect(values).toEqual([{ path: "/files/components~1chip.json/base/container/padding-inline", value: 12 }]);
  });

  test("a new file shows all its values, and a token change all of its own", () => {
    const fresh = panelValues({ by: "hand", files: { "components/new.json": { name: "new", base: { box: { gap: 4 } } } } }, () => undefined);
    expect(fresh.map((v) => v.path)).toEqual(["/files/components~1new.json/name", "/files/components~1new.json/base/box/gap"]);
    expect(panelValues(pair.candidates.a, () => undefined)).toEqual([
      { path: "/tokens/0/$value/value", value: 2 },
      { path: "/tokens/0/$value/unit", value: "px" },
    ]);
  });
});

const roundWith = (file: Record<string, string | Record<string, never>>): Pair => ({
  prompt: "p",
  candidates: { a: { by: "hand", files: { "examples/s.interface.json": file } }, b: { by: "hand", tokens: [] } },
});

describe("plan interfaces without a version", () => {
  const screen = { name: "s", system: "self", root: {} };

  test("are written against the system's current version", () => {
    const [stamped] = withSystemVersion([roundWith(screen)], "20.3.0");
    expect(stamped?.candidates.a.files?.["examples/s.interface.json"]).toEqual({ ...screen, version: "20.3.0" });
  });

  test("an interface that gives its version keeps it", () => {
    const [kept] = withSystemVersion([roundWith({ ...screen, version: "20.2.0" })], "20.3.0");
    expect(kept?.candidates.a.files?.["examples/s.interface.json"]).toMatchObject({ version: "20.2.0" });
  });
});
