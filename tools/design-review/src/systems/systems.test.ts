import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { merge, pairNames, readPair } from "../candidates/index.ts";
import { repoDir } from "../shared/repo.ts";
import { discard, tryChanges } from "./index.ts";

const hasGenerator = existsSync(join(repoDir, "tools", "palette-generator", "node_modules"));

const tried = (system: string, changes: Parameters<typeof tryChanges>[1]) => {
  const trial = tryChanges(system, changes);
  discard(trial);
  return trial;
};

describe("trying changes", () => {
  test("both candidates of every pair in pairs/ pass the check", () => {
    for (const name of pairNames()) {
      const read = readPair(name);
      if (!read.ok) throw new Error(read.error);
      const { candidates, system } = read.value;
      if (!hasGenerator && [candidates.a, candidates.b].some((c) => c.files?.["palettes.json"])) continue; // needs the palette generator installed
      for (const c of [candidates.a, candidates.b]) expect({ name, problems: tried(system, merge(c)).problems }).toEqual({ name, problems: [] });
    }
  });

  test("a color token change is refused while the system has palettes.json", () => {
    const trial = tried("self", {
      files: {},
      tokens: [{ file: "tokens/light.json", token: "color-bg", $value: { colorSpace: "srgb", components: [1, 1, 1], hex: "#ffffff" } }],
    });
    expect(trial.problems.some((p) => p.includes("palettes.json"))).toBe(true);
  });

  test("a value STYLES.md states is release work, not a problem", () => {
    const trial = tried("self", { files: {}, tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 2, unit: "px" } }] });
    expect(trial.problems).toEqual([]);
    expect(trial.release.some((p) => p.includes("size-radius-ctl"))).toBe(true);
  });

  test("the scratch copy is removed by discard", () => {
    const trial = tryChanges("self", merge());
    discard(trial);
    expect(existsSync(trial.dir)).toBe(false);
  });
});
