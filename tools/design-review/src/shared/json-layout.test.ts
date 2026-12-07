import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { relayout, valueSpans } from "./json-layout.ts";
import { repoDir } from "./repo.ts";

describe("relayout", () => {
  const text = '{\n  "a": { "b": [1, "x\\"y"], "c/d": true },\n  "e": null\n}\n';

  test("finds every value without parts by its pointer", () => {
    expect([...valueSpans(text).keys()]).toEqual(["/a/b/0", "/a/b/1", "/a/c~1d", "/e"]);
  });

  test("keeps the author's layout when only values change", () => {
    expect(relayout(text, { a: { b: [2, 'x"y'], "c/d": false }, e: "z" })).toBe('{\n  "a": { "b": [2, "x\\"y"], "c/d": false },\n  "e": "z"\n}\n');
  });

  test("writes a new shape as plain JSON", () => {
    expect(relayout(text, { a: { b: [1] } })).toBe(JSON.stringify({ a: { b: [1] } }, null, 2) + "\n");
  });

  test("writes a real file back unchanged when nothing changed", () => {
    const palettes = readFileSync(join(repoDir, "systems", "self", "palettes.json"), "utf8");
    expect(relayout(palettes, JSON.parse(palettes))).toBe(palettes);
  });
});
