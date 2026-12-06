import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { systemPaletteConfig, systemPaletteSchema } from "../api/index.ts";
import { DEFAULT_CONFIG, generate, type PaletteResult } from "../palettes/index.ts";
import { primitiveName, standaloneConfig, tokenFiles } from "./index.ts";

const systems = new URL("../../../../systems/", import.meta.url);
const readJson = (url: URL) => JSON.parse(readFileSync(url, "utf8")) as Record<string, unknown>;

function generated(definition: unknown): PaletteResult {
  const config = standaloneConfig(definition);
  if (!config.ok) throw new Error(`config error: ${config.error.code}`);
  const r = generate(config.value);
  if (!r.ok) throw new Error(`generate error: ${r.error.code}`);
  return r.value;
}

const minimal = {
  palettes: { ink: { source: "#5b6270", chroma: 0 } },
  harmonize: { toward: "ink", amount: 0.5, maxRotation: 15, minChroma: 8 },
  tones: [10, 90],
  roles: { "color-text": { light: ["ink", 10], dark: ["ink", 90] }, "color-fixed": { light: ["ink", 10], dark: ["ink", 10] } },
  checks: {},
};
const token = (hex: string) => ({ $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], hex }, $description: "d" });
const files = () => ({
  base: { $description: "base", "color-fixed": token("#000000"), "color-palette-old-1": token("#000000") },
  light: { "color-text": token("#000000") },
  dark: { "color-text": token("#ffffff") },
});

describe("standaloneConfig", () => {
  test("removes every default palette and role the config does not name", () => {
    const r = generated(minimal);
    expect(Object.keys(r.palettes)).toEqual(["ink"]);
    expect(Object.keys(r.input.roles).toSorted()).toEqual(["color-fixed", "color-text"]);
    for (const name of Object.keys(DEFAULT_CONFIG.palettes)) expect(r.palettes[name]).toBeUndefined();
  });

  test("refuses a config that leaves anything to the defaults", () => {
    const { harmonize: _, ...noHarmonize } = minimal;
    const r = standaloneConfig({ ...noHarmonize, harmonize: { toward: "ink" } });
    expect(r.ok ? null : r.error).toEqual({
      code: "incomplete-config",
      detail: { missing: ["harmonize.amount", "harmonize.maxRotation", "harmonize.minChroma"] },
    });
  });
});

describe("tokenFiles", () => {
  test("writes primitives first, replaces old ones, and turns roles into aliases", () => {
    const r = tokenFiles(generated(minimal), files());
    if (!r.ok) throw new Error(r.error.code);
    expect(Object.keys(r.value.base)).toEqual(["$description", "color-palette-ink-10", "color-palette-ink-90", "color-fixed"]);
    expect(r.value.light["color-text"]).toMatchObject({ $type: "color", $value: "{color-palette-ink-10}", $description: "d" });
    expect(r.value.dark["color-text"]).toMatchObject({ $value: "{color-palette-ink-90}" });
    expect(r.value.base["color-fixed"]).toMatchObject({ $value: "{color-palette-ink-10}" });
  });

  test("refuses a role with no token, and a base token whose tone varies by mode", () => {
    const unknown = tokenFiles(generated({ ...minimal, roles: { "color-nope": { light: ["ink", 10], dark: ["ink", 10] } } }), files());
    expect(unknown.ok ? null : unknown.error.code).toBe("unknown-token");
    const varies = tokenFiles(generated({ ...minimal, roles: { "color-fixed": { light: ["ink", 10], dark: ["ink", 90] } } }), files());
    expect(varies.ok ? null : varies.error.code).toBe("base-token-varies-by-mode");
  });
});

// The drift test: a system that takes its colors from the generator must hold exactly what its palettes.json
// generates. When it fails, run `node cli.ts --tokens ../../systems/<name>` and release the change.
describe("systems", () => {
  const withPalettes = readdirSync(systems).filter((name) => existsSync(new URL(`${name}/palettes.json`, systems)));

  test.each(withPalettes)("%s tokens equal what its palettes.json generates", (name) => {
    const dir = new URL(`${name}/`, systems);
    const result = generated(readJson(new URL("palettes.json", dir)));
    expect(result.validation.passed).toBe(true);
    const onDisk = {
      base: readJson(new URL("tokens.json", dir)),
      light: readJson(new URL("tokens/light.json", dir)),
      dark: readJson(new URL("tokens/dark.json", dir)),
    };
    const expected = tokenFiles(result, onDisk);
    if (!expected.ok) throw new Error(expected.error.code);
    expect(onDisk, `run node cli.ts --tokens ../../systems/${name}`).toEqual(expected.value);
  });

  test.each(withPalettes)("%s palettes.json has exactly the generator's config shape", (name) => {
    const parsed = systemPaletteConfig.safeParse(readJson(new URL(`${name}/palettes.json`, systems)));
    expect(parsed.success ? [] : parsed.error.issues).toEqual([]);
  });

  test.each(withPalettes)("%s palettes.schema.json is the generator's current schema", (name) => {
    expect(readJson(new URL(`${name}/schemas/palettes.schema.json`, systems)), `run node cli.ts --tokens ../../systems/${name}`).toEqual(systemPaletteSchema());
  });

  test("a misspelled key is refused", () => {
    expect(systemPaletteConfig.safeParse({ ...minimal, palettes: { ink: { sorce: "#5b6270" } } }).success).toBe(false);
  });

  test("primitive names are kind first, then palette and tone", () => {
    expect(primitiveName("series-1", 50)).toBe("color-palette-series-1-50");
  });
});
