import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { repoDir } from "../shared/repo.ts";
import { issuesOf } from "../shared/issues.ts";
import { candidateSchema, merge, pairNames, pairSchema, panelValues, readPair, screensOf } from "./index.ts";

const pair = {
  prompt: "Rounder controls",
  system: "self",
  candidates: {
    a: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 2, unit: "px" } }] },
    b: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 6, unit: "px" } }] },
  },
};

describe("pairs", () => {
  test("every pair file in pairs/ has the pair's shape", () => {
    expect(pairNames().length).toBeGreaterThan(0);
    for (const name of pairNames()) expect({ name, read: readPair(name) }).toMatchObject({ name, read: { ok: true } });
  });

  test("a well-formed pair has no problems", () => {
    expect(pairSchema.safeParse(pair).success).toBe(true);
  });

  test("names each problem of a malformed pair by where it is", () => {
    const parsed = pairSchema.safeParse({ prompt: "", system: "No Such", candidates: { a: { by: "hand", files: { "STYLES.md": {} } } } });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const problems = issuesOf(parsed.error);
    expect(problems.some((p) => p.startsWith("prompt"))).toBe(true);
    expect(problems.some((p) => p.startsWith("system"))).toBe(true);
    expect(problems.some((p) => p.startsWith("candidates"))).toBe(true);
  });

  test("a candidate that changes nothing, or a file it cannot change, is refused", () => {
    expect(candidateSchema.safeParse({ by: "hand" }).success).toBe(false);
    expect(candidateSchema.safeParse({ by: "hand", files: { "examples/x.resolved.json": {} } }).success).toBe(false);
  });

  test("reading a pair that does not exist says so", () => {
    expect(readPair("nope.json")).toEqual({ ok: false, error: "pairs/nope.json does not exist" });
    expect(readPair("../x.json").ok).toBe(false);
  });
});

describe("candidates", () => {
  test("a screen candidate gives an interface whole", () => {
    const read = readPair("alert-screen.json");
    if (!read.ok) throw new Error(read.error);
    expect(screensOf(read.value.candidates.a)).toEqual(["alert-screen"]);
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
