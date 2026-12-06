// node --test tools/design-review/test/*.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  candidateProblems,
  decide,
  discard,
  generatorDir,
  keptState,
  merge,
  newHistory,
  openRound,
  pairNames,
  pairProblems,
  panelValues,
  readPair,
  screensOf,
  relayout,
  sessionId,
  systemDir,
  toolDir,
  tryChanges,
  tweaked,
  upsertTweak,
  valueSpans,
} from "../candidate.mjs";

const schema = (name) => JSON.parse(readFileSync(join(toolDir, name), "utf8"));
const pair = { prompt: "Rounder controls", system: "self", candidates: { a: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 2, unit: "px" } }] }, b: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 6, unit: "px" } }] } } };

test("every pair in pairs/ has the pair's shape, and both its candidates pass the check", () => {
  assert.ok(pairNames().length > 0);
  for (const name of pairNames()) {
    const p = readPair(name);
    const palettes = SIDES_OF(p).some((c) => c.files?.["palettes.json"]);
    if (palettes && !existsSync(join(generatorDir, "node_modules"))) continue; // needs the palette generator installed
    for (const c of SIDES_OF(p)) {
      const tried = tryChanges(p.system, merge(c));
      discard(tried.dir);
      assert.deepEqual(tried.problems, [], `${name}: ${tried.problems.join("; ")}`);
    }
  }
});
const SIDES_OF = (p) => [p.candidates.a, p.candidates.b];

test("a pair's problems are named", () => {
  assert.deepEqual(pairProblems(pair), []);
  const bad = { prompt: "", system: "nope", candidates: { a: { by: "hand", files: { "STYLES.md": {} } } } };
  const problems = pairProblems(bad);
  assert.ok(problems.some((p) => p.startsWith("prompt")));
  assert.ok(problems.some((p) => p.includes("systems/nope")));
  assert.ok(problems.some((p) => p.includes("exactly a and b")));
});

test("a candidate is refused a color token when its system has palettes.json", () => {
  const tried = tryChanges("self", { files: {}, tokens: [{ file: "tokens/light.json", token: "color-bg", $value: { colorSpace: "srgb", components: [1, 1, 1], hex: "#ffffff" } }] });
  discard(tried.dir);
  assert.ok(tried.problems.some((p) => p.includes("palettes.json")));
});

test("a value STYLES.md states is release work, not a problem", () => {
  const tried = tryChanges("self", merge(pair.candidates.a));
  discard(tried.dir);
  assert.deepEqual(tried.problems, []);
  assert.ok(tried.release.some((p) => p.includes("size-radius-ctl")));
});

test("tweaks keep one entry per value, of the value's kind, and drop when put back", () => {
  const round = openRound("x.json", pair);
  upsertTweak(round, "a", "/tokens/0/$value/value", 3);
  upsertTweak(round, "a", "/tokens/0/$value/value", 5);
  assert.deepEqual(round.tweaks, [{ candidate: "a", path: "/tokens/0/$value/value", from: 2, to: 5 }]);
  assert.equal(tweaked(round, "a").tokens[0].$value.value, 5);
  assert.equal(round.candidates.a.tokens[0].$value.value, 2, "the candidate as given stays as given");
  assert.throws(() => upsertTweak(round, "a", "/tokens/0/$value/value", "5"), /takes a number/);
  assert.throws(() => upsertTweak(round, "a", "/tokens/0/$value", 1), /not a value/);
  upsertTweak(round, "a", "/tokens/0/$value/value", 2);
  assert.deepEqual(round.tweaks, []);
});

test("a verdict closes the round; rejecting needs a reason, picking a passing candidate", () => {
  const round = openRound("x.json", pair);
  assert.throws(() => decide(round, "reject", " "), /why/);
  assert.throws(() => decide(round, "a"), /does not pass/);
  round.checks.a = { passed: true, problems: [], release: [] };
  decide(round, "a");
  assert.equal(round.verdict, "a");
  assert.throws(() => decide(round, "b"), /no open round/);
});

test("the kept state is every pick with its tweaks, later rounds over earlier ones", () => {
  const h = newHistory(pair, "18.0.0");
  for (const [verdict, value] of [["a", 3], ["retry", 4], ["b", 7]]) {
    const r = openRound("x.json", pair);
    upsertTweak(r, verdict === "retry" ? "a" : verdict, "/tokens/0/$value/value", value);
    r.checks = { a: { passed: true }, b: { passed: true } };
    decide(r, verdict, "because");
    h.rounds.push(r);
  }
  assert.deepEqual(keptState(h), { files: {}, tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 7, unit: "px" } }] });
});

test("the panel shows the values that differ from the base, without descriptions", () => {
  const chip = JSON.parse(readFileSync(join(systemDir("self"), "components", "chip.json"), "utf8"));
  const changed = structuredClone(chip);
  changed.base.container["padding-inline"] = 12;
  changed.description = "Other words.";
  const values = panelValues({ by: "hand", files: { "components/chip.json": changed } }, (path) => (path === "components/chip.json" ? chip : undefined));
  assert.deepEqual(values, [{ path: "/files/components~1chip.json/base/container/padding-inline", value: 12 }]);
  const fresh = panelValues({ by: "hand", files: { "components/new.json": { name: "new", base: { box: { gap: 4 } } } } }, () => undefined);
  assert.deepEqual(fresh.map((v) => v.path), ["/files/components~1new.json/name", "/files/components~1new.json/base/box/gap"]);
});

test("a file is written in its author's layout when only values change", () => {
  const text = '{\n  "a": { "b": [1, "x\\"y"], "c/d": true },\n  "e": null\n}\n';
  assert.deepEqual([...valueSpans(text).keys()], ["/a/b/0", "/a/b/1", "/a/c~1d", "/e"]);
  assert.equal(relayout(text, { a: { b: [2, "x\"y"], "c/d": false }, e: "z" }), '{\n  "a": { "b": [2, "x\\"y"], "c/d": false },\n  "e": "z"\n}\n');
  assert.equal(relayout(text, { a: { b: [1] } }), JSON.stringify({ a: { b: [1] } }, null, 2) + "\n", "a new shape is written plainly");
  const palettes = readFileSync(join(systemDir("self"), "palettes.json"), "utf8");
  assert.equal(relayout(palettes, JSON.parse(palettes)), palettes);
});

test("a session's file name is its date and prompt, made unique", () => {
  const now = new Date("2026-12-06T10:00:00Z");
  const taken = new Set(["2026-12-06-a-chip-that-reads-less"]);
  assert.equal(sessionId("A chip, that reads less!", now, (id) => taken.has(id)), "2026-12-06-a-chip-that-reads-less-2");
});

test("a history file has the fields history.schema.json requires", () => {
  const s = schema("history.schema.json");
  const h = newHistory(pair, "18.0.0");
  const r = openRound("x.json", pair);
  h.rounds.push(r);
  assert.deepEqual(Object.keys(h).filter((k) => k !== "$schema").sort(), [...s.required].sort());
  assert.deepEqual(Object.keys(r).sort(), [...s.$defs.round.required].sort());
  assert.deepEqual(Object.keys(pair).sort(), [...schema("pair.schema.json").required].sort());
});

test("a screen candidate gives an interface whole, and is drawn as one", () => {
  const { candidates } = readPair("alert-screen.json");
  assert.deepEqual(screensOf(candidates.a), ["alert-screen"]);
  assert.deepEqual(screensOf({ tokens: [] }), []);
  assert.deepEqual(candidateProblems({ by: "hand", files: { "examples/x.resolved.json": {} } }, "c").length, 1);
});
