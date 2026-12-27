import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { systemPaletteConfig, systemPaletteSchema } from "../api/index.ts";
import { DEFAULT_CONFIG, generate } from "../palettes/index.ts";
import { primitiveName, standaloneConfigs, tokenFiles, type ThemeResult } from "./index.ts";

const systems = new URL("../../../../systems/", import.meta.url);
const readJson = (url: URL) => JSON.parse(readFileSync(url, "utf8")) as Record<string, unknown>;

function generated(definition: unknown): ThemeResult[] {
  const configs = standaloneConfigs(definition);
  if (!configs.ok) throw new Error(`config error: ${configs.error.code}`);
  return configs.value.map(({ id, name, config }) => {
    const r = generate(config);
    if (!r.ok) throw new Error(`generate error: ${r.error.code}`);
    return { id, name, result: r.value };
  });
}

const theme = (hue: number) => ({
  name: `Hue ${hue}`,
  palettes: { ink: { hue, chroma: 12 } },
  roles: { "color-text": { light: ["ink", 10], dark: ["ink", 90] } },
});
const minimal = {
  harmonize: { toward: "ink", amount: 0.5, maxRotation: 15, minChroma: 8 },
  checks: {},
  themes: { blue: theme(260), plum: theme(338) },
};
const token = (hex: string) => ({ $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], hex }, $description: "d" });
const files = () => ({ light: { "color-text": token("#000000") }, dark: { "color-text": token("#ffffff") } });

describe("standaloneConfigs", () => {
  test("removes every default palette and role a theme does not name", () => {
    for (const { result } of generated(minimal)) {
      expect(Object.keys(result.palettes)).toEqual(["ink"]);
      expect(Object.keys(result.input.roles)).toEqual(["color-text"]);
      for (const name of Object.keys(DEFAULT_CONFIG.palettes)) expect(result.palettes[name]).toBeUndefined();
    }
  });

  test("refuses a config that leaves anything to the defaults", () => {
    const { roles: _, ...noRoles } = theme(260);
    const r = standaloneConfigs({ ...minimal, harmonize: { toward: "ink" }, themes: { blue: noRoles } });
    expect(r.ok ? null : r.error).toEqual({
      code: "incomplete-config",
      detail: { missing: ["harmonize.amount", "harmonize.maxRotation", "harmonize.minChroma", "themes.blue.roles"] },
    });
  });

  test("refuses a config with no theme", () => {
    const r = standaloneConfigs({ ...minimal, themes: {} });
    expect(r.ok ? null : r.error.code).toBe("no-themes");
  });
});

describe("tokenFiles", () => {
  test("writes each theme's colors for both modes, and turns roles into aliases the themes share", () => {
    const r = tokenFiles(generated(minimal), files());
    if (!r.ok) throw new Error(r.error.code);
    expect(Object.keys(r.value.themes)).toEqual(["blue", "plum"]);
    const names = ["$description", "color-palette-text-light", "color-palette-text-dark"];
    expect(Object.values(r.value.themes).map((t) => Object.keys(t))).toEqual([names, names]);
    expect(r.value.themes["blue"]).not.toEqual(r.value.themes["plum"]);
    expect(r.value.light["color-text"]).toMatchObject({ $type: "color", $value: "{color-palette-text-light}", $description: "d" });
    expect(r.value.dark["color-text"]).toMatchObject({ $value: "{color-palette-text-dark}" });
  });

  test("refuses a role with no token, and themes whose roles differ", () => {
    const nope = { light: ["ink", 10], dark: ["ink", 10] };
    const other = { ...theme(338), roles: { ...theme(338).roles, "color-nope": nope } };
    const unknown = tokenFiles(generated({ ...minimal, themes: { plum: other } }), files());
    expect(unknown.ok ? null : unknown.error.code).toBe("unknown-token");
    const differ = tokenFiles(generated({ ...minimal, themes: { blue: theme(260), plum: other } }), files());
    expect(differ.ok ? null : differ.error).toEqual({ code: "roles-differ", detail: { theme: "plum", roles: ["color-nope"] } });
  });
});

describe("systems", () => {
  const withPalettes = readdirSync(systems).filter((name) => existsSync(new URL(`${name}/palettes.json`, systems)));

  test.each(withPalettes)("%s tokens equal what its palettes.json generates", (name) => {
    const dir = new URL(`${name}/`, systems);
    const themes = generated(readJson(new URL("palettes.json", dir)));
    expect(themes.filter(({ result }) => !result.validation.passed).map(({ id }) => id)).toEqual([]);
    const onDisk = {
      light: readJson(new URL("tokens/light.json", dir)),
      dark: readJson(new URL("tokens/dark.json", dir)),
      themes: Object.fromEntries(themes.map(({ id }) => [id, readJson(new URL(`tokens/themes/${id}.json`, dir))])),
    };
    const expected = tokenFiles(themes, onDisk);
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
    expect(systemPaletteConfig.safeParse({ ...minimal, themes: { blue: { ...theme(260), palettes: { ink: { sorce: "#5b6270" } } } } }).success).toBe(false);
  });

  test("primitive names are kind first, then role and mode", () => {
    expect(primitiveName("color-series-1", "dark")).toBe("color-palette-series-1-dark");
  });
});
