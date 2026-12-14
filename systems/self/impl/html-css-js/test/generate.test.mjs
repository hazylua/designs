import assert from "node:assert/strict";
import { test } from "node:test";
import { generatedFiles, generatedProblems } from "../tools/generate.mjs";

const files = generatedFiles();

test("the committed files are what the generator writes now", () => {
  assert.deepEqual(generatedProblems(), []);
});

test("spacing classes exist for the between multiples only", () => {
  const css = files["utilities.css"];
  for (const m of [0, 1, 2, 3, 4, 6, 8]) assert.match(css, new RegExp(`\\.gap-${m} \\{`));
  for (const m of [5, 7, "0\\.5", "1\\.5"]) assert.doesNotMatch(css, new RegExp(`\\.gap-${m} `));
  assert.match(css, /\.gap-section \{ gap: var\(--size-space-section\); \}/);
  assert.doesNotMatch(css, /margin[a-z-]*:/);
});

test("each scope sets again the inherited text values its tokens change", () => {
  const css = files["base.css"];
  assert.match(css, /\[data-mode\] \{ background-color: var\(--color-bg\); color: var\(--color-text\); \}/);
  assert.match(css, /\[data-density\] \{ font-size: var\(--size-type-base\); line-height: var\(--line-height-type-base\); \}/);
});

test("dark mode, a system mode and roomy density are scopes, each with its own values", () => {
  const css = files["tokens.css"];
  for (const scope of ['[data-mode="dark"]', '[data-mode="system"]', '[data-density="roomy"]']) assert.ok(css.includes(`  ${scope} {`), scope);
  assert.match(css, /@media \(prefers-color-scheme: dark\)/);
  // color-room follows color-bg, so a dark scope declares it again instead of keeping the light value from :root.
  const dark = css.slice(css.indexOf('[data-mode="dark"] {'));
  assert.match(dark.slice(0, dark.indexOf("}")), /--color-room: var\(--color-bg\);/);
});
