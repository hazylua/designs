import assert from "node:assert/strict";
import { test } from "node:test";

import { catalogProblems, svgNodes } from "../icons.mjs";

test("svgNodes keeps attributes whose names hold digits", () => {
  const nodes = svgNodes('<svg><line x1="12" x2="12.01" y1="16" y2="16" /></svg>');
  assert.deepEqual(nodes, [["line", { x1: 12, x2: 12.01, y1: 16, y2: 16 }]]);
});

test("catalogProblems names an element with no attributes", () => {
  const catalog = { source: { version: "1" }, glyphs: { dot: { source: "lucide", nodes: [["line", {}]] } } };
  assert.deepEqual(catalogProblems(catalog), ["icons/catalog.json dot: a line has no attributes"]);
});
