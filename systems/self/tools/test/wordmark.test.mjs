import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { composeWordmark, loadWordmark, wordmarkProblems } from "../wordmark.mjs";
import { composeWordmark as composeWeb, wordmarkMarkup } from "../../impl/html-css-js/wordmark.js";

const drawing = loadWordmark();
const parts = (address) => composeWordmark(address, drawing).shapes.map((s) => s.part);
const starts = (d) => [...d.matchAll(/M(-?[\d.]+)/g)].map((m) => Number(m[1]));

test("a name is drawn after hazylua and its slashes", () => {
  assert.deepEqual(parts("hazylua://ledger"), ["hazy", "lua", "scheme", "scheme-end", "name-end", "caret"]);
});

test("a hyphen parts the words by color and is not drawn", () => {
  assert.deepEqual(parts("hazylua://my-night-ledger"), ["hazy", "lua", "scheme", "scheme-end", "name-start", "name-end", "caret"]);
  const width = (address) => Number(composeWordmark(address, drawing).viewBox.split(" ")[2]);
  assert.ok(Math.abs(width("://my-ledger") - width("://myledger") - drawing["word-gap"]) < 0.02);
});

test("a tool apart from hazylua starts at the slashes, from x = 0", () => {
  const { shapes } = composeWordmark("://ledger", drawing);
  assert.equal(shapes[0].part, "scheme");
  assert.equal(starts(shapes[0].d)[0], starts(drawing.scheme.shapes.scheme)[0]);
});

test("a pair of letters sits as close as its kerning says", () => {
  const { shapes } = composeWordmark("://ka", drawing);
  const at = drawing.scheme.advance + drawing.glyphs.k.advance + drawing.kerning.ka;
  const last = starts(shapes.find((s) => s.part === "name-end").d).at(-1);
  assert.ok(Math.abs(last - at - starts(drawing.glyphs.a.d).at(-1)) < 0.02);
});

test("an address that cannot be drawn throws", () => {
  for (const address of ["ledger", "hazylua://Ledger", "hazylua://a--b", "hazylua://-a", "hazylua://a_b", "other://a"]) assert.throws(() => composeWordmark(address, drawing), /is not hazylua:\/\//);
});

test("a missing letter is a problem", () => {
  const { q, ...glyphs } = drawing.glyphs;
  assert.deepEqual(wordmarkProblems({ ...drawing, glyphs }), ["brand/wordmark.json draws no q"]);
});

test("SELF Web's module draws what the definition does, on the gallery's markup", () => {
  for (const address of ["hazylua://night-ledger", "://night-ledger", "hazylua://"]) assert.deepEqual(composeWeb(address), composeWordmark(address, drawing));
  const gallery = readFileSync(new URL("../../impl/html-css-js/examples/components.html", import.meta.url), "utf8");
  assert.ok(gallery.includes(wordmarkMarkup("hazylua://night-ledger")));
});
