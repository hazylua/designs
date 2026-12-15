import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { merge, planNames, readPlan, withSystemVersion } from "../candidates/index.ts";
import { repoDir } from "../shared/repo.ts";
import { discard, resolveSystem, systemDir, tryChanges } from "./index.ts";

const hasGenerator = existsSync(join(repoDir, "tools", "palette-generator", "node_modules"));

const tried = (system: string, changes: Parameters<typeof tryChanges>[1]) => {
  const trial = tryChanges(system, changes);
  discard(trial);
  return trial;
};

describe("trying changes", () => {
  // It copies the system and runs the check, implementations included, twice for every round of every plan, so its
  // time grows with plans/ and with what the check covers: it gets more than the one-check tests' default.
  test("both candidates of every round of every plan in plans/ pass the check", { timeout: 180_000 }, () => {
    for (const name of planNames()) {
      const read = readPlan(name);
      if (!read.ok) throw new Error(read.error);
      const { system } = read.value;
      const rounds = withSystemVersion(read.value.rounds, resolveSystem(systemDir(system)).version);
      for (const [i, { candidates }] of rounds.entries()) {
        if (!hasGenerator && [candidates.a, candidates.b].some((c) => c.files?.["palettes.json"])) continue; // needs the palette generator installed
        for (const c of [candidates.a, candidates.b])
          expect({ name, round: i + 1, problems: tried(system, merge(c)).problems }).toEqual({ name, round: i + 1, problems: [] });
      }
    }
  });

  test("a color token change is refused while the system has palettes.json", () => {
    const trial = tried("self", {
      files: {},
      tokens: [{ file: "tokens/light.json", token: "color-bg", $value: { colorSpace: "srgb", components: [1, 1, 1], hex: "#ffffff" } }],
    });
    expect(trial.problems.some((p) => p.includes("palettes.json"))).toBe(true);
  });

  test("a value STYLES.md states is written there with the token, so the change passes as it is", () => {
    const trial = tryChanges("self", { files: {}, tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 2, unit: "px" } }] });
    try {
      expect(trial.problems).toEqual([]);
      expect(trial.release).toEqual([]);
      expect(readFileSync(join(trial.dir, "STYLES.md"), "utf8")).toContain("`size-radius-ctl` 2 for controls");
    } finally {
      discard(trial);
    }
  });

  test("the scratch copy is removed by discard", () => {
    const trial = tryChanges("self", merge());
    discard(trial);
    expect(existsSync(trial.dir)).toBe(false);
  });
});
