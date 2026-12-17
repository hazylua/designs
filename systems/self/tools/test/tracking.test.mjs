import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { trackingOf, trackingSteps } from "../tracking.mjs";

const rule = { a: -0.0254, b: 0.414, c: -0.1745 };

test("the rule sets large type closer and leaves reading sizes at 0", () => {
  assert.equal(trackingOf(40, rule), -0.025);
  assert.equal(trackingOf(18, rule), -0.007);
  for (const px of [12, 13, 14, 16]) assert.equal(Object.is(trackingOf(px, rule), 0), true);
});

test("every type step in tokens.json has the tracking the rule gives it", () => {
  const { steps } = trackingSteps(JSON.parse(readFileSync(new URL("../../tokens.json", import.meta.url), "utf8")));
  assert.equal(steps.length, 8);
  for (const s of steps) assert.equal(s.has, s.wanted, `tracking-type-${s.step}`);
});
