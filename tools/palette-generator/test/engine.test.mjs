// node --test tools/palette-generator/test/*.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contrastRatio, DEFAULT_CONFIG, generate, normalizeHex, PaletteConfigError, simulateCvd } from "../engine/index.mjs";

const examples = new URL("../examples/", import.meta.url);
const code = (fn) => {
  try {
    fn();
  } catch (e) {
    assert.ok(e instanceof PaletteConfigError, e);
    return e.code;
  }
  assert.fail("expected a PaletteConfigError");
};

test("normalizeHex expands, lowercases and rejects", () => {
  assert.equal(normalizeHex(" #ABC "), "#aabbcc");
  assert.equal(normalizeHex("5b6270"), "#5b6270");
  for (const bad of ["", "#abcd", "#gggggg", null, 12]) assert.equal(normalizeHex(bad), null);
});

test("contrast matches WCAG's endpoints", () => {
  assert.equal(Math.round(contrastRatio(0xff000000, 0xffffffff) * 100) / 100, 21);
  assert.equal(contrastRatio(0xff777777, 0xff777777), 1);
});

test("CVD simulation leaves greys grey", () => {
  for (const type of ["protanopia", "deuteranopia", "tritanopia"]) {
    const out = simulateCvd(0xff808080, type);
    const [r, g, b] = [(out >> 16) & 255, (out >> 8) & 255, out & 255];
    assert.ok(Math.abs(r - g) <= 2 && Math.abs(g - b) <= 2, `${type}: ${r},${g},${b}`);
  }
});

test("the same config gives the same output", () => {
  assert.deepEqual(generate(), generate());
});

test("every committed example matches what the engine generates now", () => {
  for (const name of ["self", "self-17-accent", "blue", "orange", "teal-fine-tones"]) {
    const config = JSON.parse(readFileSync(new URL(`${name}.config.json`, examples), "utf8"));
    const expected = JSON.parse(readFileSync(new URL(`${name}.json`, examples), "utf8"));
    assert.deepEqual(generate(config), expected, `${name}: run node tools/palette-generator/cli.mjs --examples`);
  }
});

test("the defaults generate every palette at every tone and pass their own checks", () => {
  const r = generate();
  assert.deepEqual(Object.keys(r.palettes), Object.keys(DEFAULT_CONFIG.palettes));
  for (const p of Object.values(r.palettes)) {
    assert.deepEqual(Object.keys(p.tones), DEFAULT_CONFIG.tones.map(String));
    assert.equal(p.tones["0"], "#000000");
    assert.equal(p.tones["100"], "#ffffff");
  }
  assert.equal(r.validation.passed, true, JSON.stringify(r.validation.results.filter((x) => !x.ok)));
});

test("tone is L*: tones rise in lightness", () => {
  const { tones } = generate().palettes.primary;
  const lum = Object.values(tones).map((hex) => contrastRatio(0xff000000, (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0));
  for (let i = 1; i < lum.length; i++) assert.ok(lum[i] >= lum[i - 1]);
});

test("a derived palette's chroma is capped by chromaFactor", () => {
  const r = generate({ palettes: { primary: { source: "#2a78d6" } } });
  assert.ok(Math.abs(r.palettes.secondary.chroma - 16) < 0.01, "a vivid primary leaves secondary at 16");
  const grey = generate({ palettes: { primary: { source: "#808080" } } });
  assert.ok(grey.palettes.secondary.chroma <= grey.palettes.primary.chroma * 0.44 + 1e-9);
});

test("harmonization rotates at most maxRotation, and not toward a grey", () => {
  const r = generate();
  const step = r.palettes.danger.trace.find((s) => s.step === "harmonize");
  assert.ok(Math.abs(step.rotation) <= DEFAULT_CONFIG.harmonize.maxRotation);
  const grey = generate({ palettes: { primary: { source: "#111111" } } });
  assert.equal(grey.palettes.danger.trace.find((s) => s.step === "harmonize").skipped, "target-achromatic");
});

test("a hue band holds a status color after harmonization", () => {
  const r = generate({ palettes: { primary: { source: "#008f8f" } } });
  assert.equal(r.palettes.success.hue, 170);
  assert.ok(r.palettes.success.trace.some((s) => s.step === "hue-band"));
});

test("validation reports collisions instead of hiding them", () => {
  const r = generate({ palettes: { primary: { source: "#c2570c" } } });
  assert.equal(r.validation.passed, false);
  assert.ok(r.validation.results.some((x) => !x.ok && x.check === "distinct" && x.roles.includes("primary") && x.roles.includes("danger")));
});

test("bad configs are errors with stable codes", () => {
  assert.equal(code(() => generate({ palettes: { primary: { source: "red" } } })), "invalid-color");
  assert.equal(code(() => generate({ palettes: { secondary: { from: "nope" } } })), "unknown-palette");
  assert.equal(code(() => generate({ palettes: { primary: { from: "secondary" } } })), "palette-cycle");
  assert.equal(code(() => generate({ palettes: { primary: {} } })), "no-source");
  assert.equal(code(() => generate({ tones: [50, 101] })), "invalid-number");
  assert.equal(code(() => generate({ roles: { text: { light: ["neutral", 10] } } })), "invalid-role");
  assert.equal(code(() => generate({ checks: { contrast: [{ fg: "ghost", bg: "surface", min: 3 }] } })), "unknown-role");
});
