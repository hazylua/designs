import assert from "node:assert/strict";
import { test } from "node:test";
import { generatedFiles, generatedProblems } from "../tools/generate.mjs";

const files = generatedFiles();

test("the committed files are what the generator writes now", () => {
  assert.deepEqual(generatedProblems(), []);
});

test("spacing classes exist for the between multiples only", () => {
  const css = files["utilities.css"];
  for (const m of [0, 2, 4, 6, 10]) assert.match(css, new RegExp(`\\.gap-${m} \\{`));
  for (const m of [1, 3, 5, 8, "0\\.5", "1\\.5"]) assert.doesNotMatch(css, new RegExp(`\\.gap-${m} `));
  assert.match(css, /\.gap-section \{ gap: var\(--size-space-section\); \}/);
  assert.doesNotMatch(css, /margin[a-z-]*:/);
});

test("each scope sets again the inherited text values its tokens change", () => {
  const css = files["base.css"];
  assert.match(css, /\[data-mode\] \{ background-color: var\(--color-bg\); color: var\(--color-text\); --self-ground: color-bg; --self-ground-fill: var\(--color-bg\); \}/);
  assert.match(css, /\[data-density\]:not\(:root\) \{ font-size: var\(--size-type-base\); line-height: var\(--line-height-type-base\); \}/);
});

test("dark mode, a system mode and roomy density are scopes, each with its own values", () => {
  const css = files["tokens.css"];
  for (const scope of ['[data-mode="dark"]', '[data-mode="system"]', '[data-density="roomy"]']) assert.ok(css.includes(`  ${scope} {`), scope);
  assert.match(css, /@media \(prefers-color-scheme: dark\)/);
  const dark = css.slice(css.indexOf('[data-mode="dark"] {'));
  assert.match(dark.slice(0, dark.indexOf("}")), /--color-glass: var\(--color-bg\);/);
});

test("every component rule has no specificity, so the later of two looks wins as it does in the resolver", () => {
  const css = files["components.css"];
  const layer = css.slice(css.indexOf("@layer self.components {"));
  const selectors = [...layer.matchAll(/^ *([^@\s{}/][^{}\n]*?) *\{$/gm)].map((m) => m[1]);
  assert.ok(selectors.length > 300);
  for (const s of selectors) assert.match(s, /^:where\(.*\)(::before|::after|::backdrop)?$/, s);
  assert.doesNotMatch(layer, /(?<![a-z-])margin[a-z-]*: (?!0;|-0\.25em;|-2px;|4px;)/);
});

test("a line that scrolls keeps its ink, and still measures 1em", () => {
  const css = files["components.css"];
  const rules = [...css.matchAll(/\{([^{}]*\n {4}overflow: auto;[^{}]*)\}/g)].map((m) => m[1]).filter((r) => /\n {4}line-height: 1;/.test(r));
  assert.ok(rules.length > 0);
  for (const r of rules) {
    assert.match(r, /padding-block: 0\.25em;/);
    assert.match(r, /margin-block: -0\.25em;/);
  }
  assert.match(css, /:where\(select\[data-scope\]\) \{\n\s*line-height: normal;/);
});

test("a side's own border width wins over the border's, whichever look gives which", () => {
  const css = files["components.css"];
  assert.match(css, /border-block-start-width: var\(--panel-container-border-block-start-width, var\(--panel-container-border-width\)\);/);
  assert.match(css, /--panel-container-border-block-start-width: initial;/);
});

test("truncated text clips only along its line, so the ink past a 1em line shows", () => {
  const css = files["components.css"];
  assert.match(css, /overflow: clip visible;\n\s*text-overflow: ellipsis;/);
  assert.doesNotMatch(css, /overflow: hidden;\n\s*text-overflow: ellipsis;/);
});

test("a flourish over other parts never takes their clicks", () => {
  const css = files["components.css"];
  for (const part of ["lines", "faint"]) {
    const rule = css.split(`:where([data-scope="sidebar"][data-part="${part}"]) {`)[1].split("}")[0];
    assert.match(rule, /pointer-events: none;/);
  }
});

test("a hatch repeats in whole pixels, so its lines meet from tile to tile", () => {
  const tiles = [...files["components.css"].matchAll(/linear-gradient\((?:45|135)deg,[^;]*;\s*(?:--[a-z-]*)?background-size: ([^;]+);/g)].map((m) => m[1]);
  for (const tile of tiles) assert.match(tile, /^(\d+)px \1px$/);
  assert.ok(tiles.length > 0);
});
