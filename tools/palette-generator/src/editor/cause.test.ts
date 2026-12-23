import { describe, expect, test } from "vitest";
import { generate, type ConfigOverrides } from "../palettes/index.ts";
import { causeText } from "./cause.ts";
import { createTranslator } from "./messages.ts";

const t = createTranslator();

const causeOf = (overrides: ConfigOverrides): string => {
  const result = generate(overrides);
  return result.ok ? "" : causeText(result.error, t, "en");
};

describe("causeText", () => {
  test.each<[string, ConfigOverrides]>([
    ["the list of tones is empty", { tones: [] }],
    ["each tone must be a number from 0 to 100", { tones: [10, 101] }],
    ["the chroma of a must be a number from 0 to 200", { palettes: { a: { source: "#123456", chroma: Number.NaN } } }],
    ["the chroma cap of a must be a number of at least 0", { palettes: { a: { from: "primary", chromaFactor: -1 } } }],
    ["each end of the hue band of a must be a number from 0 to 360", { palettes: { a: { source: "#123456", hueBand: [10, Number.NaN] } } }],
    ["the harmonization amount must be a number from 0 to 1", { harmonize: { amount: 2 } }],
    ["the source of a isn't a hex color", { palettes: { a: { source: "red" } } }],
    ['a uses the palette "gone", which doesn\'t exist', { palettes: { a: { from: "gone" } } }],
    ["a and b depend on each other", { palettes: { a: { from: "b" }, b: { from: "a" } } }],
    ['the checks use the role "gone", which doesn\'t exist', { checks: { contrast: [{ fg: "gone", bg: "gone", min: 3 }] } }],
    ['the "text" role has a hue check, so the "neutral" palette needs a hue band', { checks: { semantic: { roles: ["text"] } } }],
  ])("says %s", (cause, overrides) => {
    expect(causeOf(overrides)).toBe(cause);
  });
});
