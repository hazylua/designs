import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { namedSpaceProblems, spaceRule, spaceScale } from "../space.mjs";

const tokens = JSON.parse(readFileSync(new URL("../../tokens.json", import.meta.url), "utf8"));
const withRule = (space) => ({ ...tokens, $extensions: { "hazylua.self": { ...tokens.$extensions["hazylua.self"], space } } });

test("tokens.json states the space rule STYLES.md describes", () => {
  const rule = spaceRule(tokens);
  assert.deepEqual(rule.problems, []);
  assert.deepEqual(rule.between, [2, 4, 6, 10]);
  assert.deepEqual(rule.inside, [0.5, 1, 1.5, 3]);
  assert.equal(rule.unit, 4);
  assert.deepEqual(spaceScale(rule), [0, 2, 4, 6, 8, 12, 16, 24, 40]);
  assert.deepEqual(namedSpaceProblems(tokens, rule), []);
});

test("a rule that is missing, out of order or lists a multiple twice is a problem", () => {
  assert.match(spaceRule({ ...tokens, $extensions: {} }).problems.join(), /states no space rule/);
  assert.match(spaceRule(withRule({ between: [1, 3, 2], inside: [0.5] })).problems.join(), /increasing order/);
  assert.match(spaceRule(withRule({ between: [1, 2], inside: [2] })).problems.join(), /both between and inside/);
  assert.match(spaceRule(withRule({ between: [0, 1], inside: [0.5] })).problems.join(), /positive numbers/);
});

test("a named space off the between multiples is a problem", () => {
  const off = { ...tokens, "size-space-section": { ...tokens["size-space-section"], $value: { value: 1.25, unit: "rem" } } };
  const [problem] = namedSpaceProblems(off, spaceRule(off));
  assert.match(problem, /size-space-section is 20px, 5 times size-space/);
});
