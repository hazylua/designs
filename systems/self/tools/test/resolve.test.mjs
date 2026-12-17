// Tests of the resolver, against the system as it is. Run from the repository's root:
//   node --test systems/self/tools/test/*.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root, system } from "../check.mjs";
import { format, resolveInterface } from "../resolve.mjs";

const examples = readdirSync(join(root, "examples")).filter((f) => f.endsWith(".interface.json"));
const load = (f) => JSON.parse(readFileSync(join(root, "examples", f), "utf8"));
const frame = (content) => ({ name: "t", description: "t", system: "self", version: system.version, root: { pattern: "workbench-frame", fill: { content } } });

test("the same interface resolves to the same text every time", () => {
  for (const f of examples) assert.equal(format(resolveInterface(system, load(f)).spec), format(resolveInterface(system, load(f)).spec));
});

test("every example resolves in every mode and density with no problem", () => {
  for (const f of examples) for (const { combo } of system.sets) assert.deepEqual(resolveInterface(system, load(f), combo).problems, [], `${f} in ${JSON.stringify(combo)}`);
});

test("a value names its token, the aliases it went through and the look that set it", () => {
  const { spec } = resolveInterface(system, frame([]), { mode: "light", density: "compact" });
  const fill = spec.root.parts.frame.fill;
  assert.equal(fill.token, "color-bg");
  assert.match(fill.via.at(-1), /^color-palette-neutral-\d+$/);
  assert.equal(fill.from, "base");
  assert.match(fill.value, /^#[0-9a-f]{6}$/);
});

test("current takes the foreground of the box a part sits in", () => {
  const { spec } = resolveInterface(system, frame([]));
  assert.equal(spec.root.parts.title.color.current, "color-text");
  assert.equal(spec.root.parts.title.color.value, spec.root.parts.frame.foreground.value);
});

test("an item on a ground it does not list is an unsupported combination", () => {
  // A Panel's body is color-surface; this Stat is made to lie only on color-bg.
  const stat = structuredClone(system.components.get("stat"));
  stat.grounds = ["{color-bg}"];
  const components = new Map(system.components).set("stat", stat);
  const { problems } = resolveInterface({ ...system, components }, frame([{ component: "panel", text: { title: "x" }, fill: { content: [{ component: "stat" }] } }]));
  assert.ok(problems.some((p) => /stat lies on color-surface/.test(p)), problems.join("\n"));
});

test("a color under its minimum on what lies under it is a problem", () => {
  const panel = structuredClone(system.components.get("panel"));
  const title = panel.anatomy.find((p) => p.type === "text").part;
  panel.base[title].color = "{color-border}";
  const components = new Map(system.components).set("panel", panel);
  const { problems } = resolveInterface({ ...system, components }, frame([{ component: "panel", text: { title: "x" }, fill: { content: ["y"] } }]));
  assert.ok(problems.some((p) => p.includes(` ${title}: `) && p.includes("minimum 4.5:1")), problems.join("\n"));
});

test("an axis chosen per row is given as what each value changes on that row", () => {
  const { spec } = resolveInterface(system, frame([{ pattern: "verdict-table" }]));
  const table = spec.root.fill.content[0].holds.table;
  assert.equal(table.picks.tone, undefined);
  const success = table.per.tone.values.success.row.fill;
  assert.deepEqual(success.mix, ["{color-surface}", "{color-success}", 0.12]);
  assert.match(success.value, /^#[0-9a-f]{6}$/);
});

test("an unknown token is a problem, never a guess", () => {
  const panel = structuredClone(system.components.get("panel"));
  panel.base[panel.anatomy[0].part].fill = "{color-nowhere}";
  const components = new Map(system.components).set("panel", panel);
  const { problems } = resolveInterface({ ...system, components }, frame([{ component: "panel", text: { title: "x" } }]));
  assert.ok(problems.some((p) => p.includes("{color-nowhere} is not a token")), problems.join("\n"));
});
