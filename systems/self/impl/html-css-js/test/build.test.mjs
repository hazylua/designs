import assert from "node:assert/strict";
import { test } from "node:test";
import { bundleParts, minify } from "../tools/build.mjs";

test("minifying keeps every space that can change a rule's meaning", () => {
  assert.equal(minify("/* a note */\n.a :hover ,\n.b {\n  color: red;\n  margin: 0 auto;\n}\n"), ".a :hover , .b{color: red;margin: 0 auto}");
  assert.equal(minify("@media (pointer: coarse) {\n  :where(.a)::after { content: \"\"; }\n}"), '@media (pointer: coarse){:where(.a)::after{content: ""}}');
});

test("the bundle takes self-web.css's layer order and its six files in order", () => {
  const { layers, imports } = bundleParts();
  assert.equal(layers, "@layer self.tokens, self.base, self.components, self.patterns, self.utilities;");
  assert.deepEqual(imports, ["fonts.css", "tokens.css", "base.css", "components.css", "patterns.css", "utilities.css"]);
});
