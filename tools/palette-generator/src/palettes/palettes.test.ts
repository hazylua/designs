import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { contrastRatio, DEFAULT_CONFIG, generate, normalizeHex, simulateCvd, type ConfigOverrides, type PaletteResult } from "./index.ts";

const examples = new URL("../../examples/", import.meta.url);

function generated(config?: ConfigOverrides): PaletteResult {
  const r = generate(config);
  if (!r.ok) throw new Error(`unexpected config error: ${r.error.code}`);
  return r.value;
}

function errorCode(config: unknown): string {
  const r = generate(config as ConfigOverrides);
  if (r.ok) throw new Error("expected a config error");
  return r.error.code;
}

describe("color math", () => {
  test("normalizeHex expands, lowercases and rejects", () => {
    expect(normalizeHex(" #ABC ")).toBe("#aabbcc");
    expect(normalizeHex("5b6270")).toBe("#5b6270");
    for (const bad of ["", "#abcd", "#gggggg", null, 12]) expect(normalizeHex(bad)).toBeNull();
  });

  test("contrast matches WCAG's endpoints", () => {
    expect(Math.round(contrastRatio(0xff000000, 0xffffffff) * 100) / 100).toBe(21);
    expect(contrastRatio(0xff777777, 0xff777777)).toBe(1);
  });

  test("CVD simulation leaves greys grey", () => {
    for (const type of ["protanopia", "deuteranopia", "tritanopia"] as const) {
      const out = simulateCvd(0xff808080, type);
      const [r, g, b] = [(out >> 16) & 255, (out >> 8) & 255, out & 255];
      expect(Math.abs(r - g) <= 2 && Math.abs(g - b) <= 2, `${type}: ${r},${g},${b}`).toBe(true);
    }
  });
});

describe("generate", () => {
  test("the same config gives the same output", () => {
    expect(generate()).toEqual(generate());
  });

  test("every committed example matches what the engine generates now", () => {
    for (const name of ["self", "self-17-accent", "blue", "orange", "teal-fine-tones"]) {
      const config = JSON.parse(readFileSync(new URL(`${name}.config.json`, examples), "utf8")) as ConfigOverrides;
      const expected: unknown = JSON.parse(readFileSync(new URL(`${name}.json`, examples), "utf8"));
      expect(generated(config), `${name}: run pnpm examples`).toEqual(expected);
    }
  });

  test("the defaults generate every palette at every tone and pass their own checks", () => {
    const r = generated();
    expect(Object.keys(r.palettes)).toEqual(Object.keys(DEFAULT_CONFIG.palettes));
    for (const p of Object.values(r.palettes)) {
      expect(Object.keys(p.tones)).toEqual(DEFAULT_CONFIG.tones.map(String));
      expect(p.tones["0"]).toBe("#000000");
      expect(p.tones["100"]).toBe("#ffffff");
    }
    expect(r.validation.results.filter((x) => !x.ok)).toEqual([]);
    expect(r.validation.passed).toBe(true);
  });

  test("tone is L*: tones rise in lightness", () => {
    const lum = Object.values(generated().palettes["primary"]?.tones ?? {}).map((hex) =>
      contrastRatio(0xff000000, (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0),
    );
    for (let i = 1; i < lum.length; i++) expect(lum[i]).toBeGreaterThanOrEqual(lum[i - 1] ?? 0);
  });

  test("a derived palette's chroma is capped by chromaFactor", () => {
    const vivid = generated({ palettes: { primary: { source: "#2a78d6" } } });
    expect(vivid.palettes["secondary"]?.chroma).toBeCloseTo(16, 2);
    const grey = generated({ palettes: { primary: { source: "#808080" } } });
    expect(grey.palettes["secondary"]?.chroma).toBeLessThanOrEqual((grey.palettes["primary"]?.chroma ?? 0) * 0.44 + 1e-9);
  });

  test("harmonization rotates at most maxRotation, and not toward a grey", () => {
    const step = generated().palettes["danger"]?.trace.find((s) => s.step === "harmonize");
    expect(step && "rotation" in step && Math.abs(step.rotation)).toBeLessThanOrEqual(DEFAULT_CONFIG.harmonize.maxRotation);
    const grey = generated({ palettes: { primary: { source: "#111111" } } });
    expect(grey.palettes["danger"]?.trace.find((s) => s.step === "harmonize")).toMatchObject({ skipped: "target-achromatic" });
  });

  test("a hue band holds a status color after harmonization", () => {
    const r = generated({ palettes: { primary: { source: "#008f8f" } } });
    expect(r.palettes["success"]?.hue).toBe(170);
    expect(r.palettes["success"]?.trace.some((s) => s.step === "hue-band")).toBe(true);
  });

  test("validation reports collisions instead of hiding them", () => {
    const r = generated({ palettes: { primary: { source: "#c2570c" } } });
    expect(r.validation.passed).toBe(false);
    expect(r.validation.results.some((x) => !x.ok && x.check === "distinct" && x.roles.includes("primary") && x.roles.includes("danger"))).toBe(true);
  });

  test("bad configs are errors with stable codes", () => {
    expect(errorCode([])).toBe("config-not-object");
    expect(errorCode({ palettes: { primary: { source: "red" } } })).toBe("invalid-color");
    expect(errorCode({ palettes: { secondary: { from: "nope" } } })).toBe("unknown-palette");
    expect(errorCode({ palettes: { primary: { from: "secondary" } } })).toBe("palette-cycle");
    expect(errorCode({ palettes: { primary: {} } })).toBe("no-source");
    expect(errorCode({ palettes: { primary: { hue: 292 } } })).toBe("hue-without-chroma");
    expect(errorCode({ palettes: { primary: { hue: 292, chroma: 20, source: "#5b6270" } } })).toBe("source-and-from");
    expect(errorCode({ tones: [50, 101] })).toBe("invalid-number");
    expect(errorCode({ roles: { text: { light: ["neutral", 10] } } })).toBe("invalid-role");
    expect(errorCode({ checks: { contrast: [{ fg: "ghost", bg: "surface", min: 3 }] } })).toBe("unknown-role");
  });
});
