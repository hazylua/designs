// Tests of the HTML adapter, against Self's examples. Run from the repository's root:
//   node --test tools/adapters/test/*.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repo } from "../../preview.mjs";
import { resolvedToHtml } from "../html.mjs";

const dir = join(repo, "systems", "self");
const examples = readdirSync(join(dir, "examples")).filter((f) => f.endsWith(".resolved.json"));
const load = (f) => JSON.parse(readFileSync(join(dir, "examples", f), "utf8"));

test("every example draws, the same every time", () => {
  for (const f of examples) assert.equal(resolvedToHtml(load(f), dir).html, resolvedToHtml(load(f), dir).html, f);
});

test("the words the interface gives and the parts' own words are drawn", () => {
  const { html } = resolvedToHtml(load("latency-review.resolved.json"), dir);
  for (const words of ["Export", "Latency by service", "Threshold", "Live", "hazy"]) assert.ok(html.includes(`>${words}<`), words);
  const alert = resolvedToHtml(load("alert-settings.resolved.json"), dir).html;
  for (const words of ["Notify", "Milliseconds, at the 95th percentile.", "Saved 2 minutes ago"]) assert.ok(alert.includes(`>${words}<`), words);
});

test("every custom property the page uses is declared for the interface's context", () => {
  for (const f of examples) {
    const { html } = resolvedToHtml(load(f), dir);
    const declared = new Set([...html.matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]));
    for (const [, name] of html.matchAll(/var\(--([a-z0-9-]+)\)/g)) if (!name.startsWith("fx-")) assert.ok(declared.has(name), `${f}: --${name}`);
  }
});

test("a dark interface declares the dark values", () => {
  const spec = load("conversation.resolved.json");
  assert.equal(spec.context.mode, "dark");
  const bg = spec.root.ground.value;
  assert.match(resolvedToHtml(spec, dir).html, new RegExp(`--color-bg:${bg}`, "i"));
});

test("what the page does not draw is listed", () => {
  const { html, skipped } = resolvedToHtml(load("latency-review.resolved.json"), dir);
  assert.ok(skipped.length > 0);
  assert.match(html, /<!-- Not drawn:/);
});
