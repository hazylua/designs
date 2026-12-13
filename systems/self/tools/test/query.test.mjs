// Tests of the manifest and the query module, against the system as it is. Run from the repository's root:
//   node --test systems/self/tools/test/*.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root, system } from "../check.mjs";
import { definitionFiles } from "../definitions.mjs";
import { buildManifest, manifestText } from "../manifest.mjs";
import { answer, OPERATIONS } from "../query.mjs";

const rejected = JSON.parse(readFileSync(join(root, "tools", "test", "fixtures", "rejected.interface.json"), "utf8"));
const example = (name) => JSON.parse(readFileSync(join(root, "examples", `${name}.interface.json`), "utf8"));
const ask = async (name, input) => {
  const out = await answer(name, input);
  assert.ok(out.ok, out.error);
  return out.value;
};

test("the manifest is written the same way every time and matches the committed file", () => {
  assert.equal(manifestText(root), manifestText(root));
  assert.equal(readFileSync(join(root, "manifest.json"), "utf8"), manifestText(root));
});

test("the manifest names every component, pattern and example", () => {
  const m = buildManifest(root);
  const names = (folder, suffix) => readdirSync(join(root, folder)).filter((f) => f.endsWith(suffix)).map((f) => f.slice(0, -suffix.length)).sort();
  const defined = (kind) => definitionFiles(root, kind).map((d) => d.name).sort();
  assert.deepEqual(m.components.map((c) => c.name).sort(), defined("components"));
  assert.deepEqual(m.patterns.map((p) => p.name).sort(), defined("patterns"));
  assert.deepEqual(m.examples.map((x) => x.name).sort(), names("examples", ".interface.json"));
  assert.equal(m.version, system.version);
  assert.deepEqual(m.components.find((c) => c.name === "button").axes.variant.values, ["primary", "secondary", "danger", "ghost", "link", "icon"]);
});

test("every operation has a description and an input schema", () => {
  for (const [name, op] of Object.entries(OPERATIONS)) {
    assert.ok(op.description.length > 20, name);
    assert.equal(op.input.type, "object", name);
  }
});

test("find_patterns ranks by shared words and names only patterns that exist", async () => {
  const { patterns } = await ask("find_patterns", { words: "a table of results with filters" });
  assert.deepEqual(patterns.slice(0, 2).map((p) => p.name).sort(), ["ranges-and-filters", "verdict-table"]);
  const { patterns: settings } = await ask("find_patterns", { words: "settings to change preferences" });
  assert.equal(settings[0].name, "preferences");
});

test("list_tokens gives a token's value in a context and the aliases it follows", async () => {
  const { tokens } = await ask("list_tokens", { names: ["color-bg"], context: { mode: "dark" } });
  assert.equal(tokens.length, 1);
  assert.match(tokens[0].value, /^#[0-9a-f]{6}$/);
  assert.match(tokens[0].via[0], /^color-palette-neutral-\d+$/);
  assert.equal((await answer("list_tokens", { context: { mode: "sepia" } })).ok, false);
});

test("get_rules gives each rule its sentence from STYLES.md", async () => {
  const rules = await ask("get_rules", { level: "must" });
  assert.ok(rules.length > 0);
  for (const r of rules) {
    assert.equal(r.level, "must");
    assert.ok(r.text?.includes(r.quote), r.id);
  }
});

test("a name that does not exist and a path outside the system are refused", async () => {
  assert.match((await answer("get_component", { name: "color-picker" })).error, /not in components/);
  assert.equal((await answer("read_file", { path: "../../README.md" })).ok, false);
  assert.equal((await answer("no_such_operation", {})).ok, false);
});

test("validate_interface passes an example and gives its resolved specification", async () => {
  const out = await ask("validate_interface", { interface: example("alert-settings") });
  assert.deepEqual(out.problems, []);
  assert.equal(out.ok, true);
  assert.equal(out.resolved.root.pattern, "workbench-frame");
});

test("validate_interface rejects improvised design: an invented variant, a raw color, a missing component and a MUST departed from", async () => {
  const { ok, problems } = await ask("validate_interface", { interface: rejected });
  assert.equal(ok, false);
  const said = problems.join("\n");
  assert.match(said, /chooses variant tertiary, which button does not have/);
  assert.match(said, /chooses tone #ff6600, which dot does not have/);
  assert.match(said, /color-picker is not a component/);
  assert.match(said, /departs from nothing-shifts, a MUST rule/);
});

test("validate_interface rejects a style the schema has no place for, and a deviation from an unknown rule", async () => {
  const styled = structuredClone(example("alert-settings"));
  styled.root.fill.content[0].style = { fill: "#ffeedd" };
  assert.match((await ask("validate_interface", { interface: styled })).problems.join("\n"), /content\[0\]\.style: no such property/);
  const unknown = { ...example("alert-settings"), deviations: [{ rule: "be-nice", reason: "Because." }] };
  assert.match((await ask("validate_interface", { interface: unknown })).problems.join("\n"), /be-nice, which is not a rule/);
  const should = (await ask("get_rules", { level: "should" }))[0].id;
  assert.equal((await ask("validate_interface", { interface: { ...example("alert-settings"), deviations: [{ rule: should, reason: "A test." }] } })).ok, true);
});

test("resolve_interface explains one value by JSON Pointer", async () => {
  const out = await ask("resolve_interface", { interface: example("alert-settings"), at: "/root/parts/frame/fill" });
  assert.equal(out.resolved.token, "color-bg");
  assert.equal(out.resolved.from, "base");
  assert.equal((await answer("resolve_interface", { interface: example("alert-settings"), at: "/root/nothing" })).ok, false);
});
