// Tests of the stated values and the release helpers. Run from the repository's root:
//   node --test systems/self/tools/test/*.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root, system } from "../check.mjs";
import { compareVersions, nextVersion, withEntry } from "../release.mjs";
import { differing, statements, withTokenValues } from "../stated-values.mjs";

const spec = readFileSync(join(root, "STYLES.md"), "utf8");
/** The system's token sets with one token's value replaced in every set. */
const withToken = (name, value) => system.sets.map((s) => ({ ...s, tokens: { ...s.tokens, [name]: value } }));

test("STYLES.md states every value the check compares, and each agrees with the tokens", () => {
  const found = statements(spec);
  assert.deepEqual(found.missing, []);
  assert.ok(found.colorRows >= 15);
  assert.equal(found.typeSteps, 5);
  assert.ok(found.found.some((s) => s.token === "color-series-6" && s.context === "dark"));
  assert.deepEqual(differing(spec, system.sets), []);
});

test("a changed token is written where STYLES.md states it, and nowhere else", () => {
  const sets = withToken("size-radius-ctl", { value: 6, unit: "px" });
  const off = differing(spec, sets);
  assert.deepEqual(off.map((d) => [d.token, d.stated, d.wanted]), [["size-radius-ctl", "4", "6"]]);
  const { text, changed } = withTokenValues(spec, sets);
  assert.equal(changed, 1);
  assert.match(text, /`size-radius-ctl` 6 for controls/);
  assert.equal(text.length, spec.length);
  assert.deepEqual(differing(text, sets), []);
});

test("a changed color is written in its mode's column only", () => {
  const light = system.sets.find((s) => s.combo.mode === "light").tokens["color-bg"];
  const sets = system.sets.map((s) => (s.combo.mode === "dark" ? s : { ...s, tokens: { ...s.tokens, "color-bg": { ...light, components: [1, 1, 1] } } }));
  const { text } = withTokenValues(spec, sets);
  assert.match(text, /^\| `color-bg` \|[^|]*\| `#ffffff` \| `#0b0b0c` \|/m);
});

test("versions compare and step by semantic versioning", () => {
  assert.equal(nextVersion("20.1.0", "major"), "21.0.0");
  assert.equal(nextVersion("20.1.3", "minor"), "20.2.0");
  assert.equal(nextVersion("20.1.3", "patch"), "20.1.4");
  assert.equal(compareVersions("20.10.0", "20.9.9"), 1);
  assert.equal(compareVersions("20.1.0", "20.1.0"), 0);
});

test("a release's entry goes above the newest one", () => {
  const out = withEntry("# Changelog\n\nIntro.\n\n## [1.0.0] - 2026-01-01\n\nFirst.\n", "2.0.0", "2026-12-07", "Second.\n");
  assert.equal(out, "# Changelog\n\nIntro.\n\n## [2.0.0] - 2026-12-07\n\nSecond.\n\n## [1.0.0] - 2026-01-01\n\nFirst.\n");
});
