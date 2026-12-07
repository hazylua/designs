import { expect, test } from "vitest";
import { emptyPanel, kindOf, matches, panelReducer, valueOfDraft } from "./panel.ts";

test("a typed draft is kept per value until it is put back", () => {
  const typed = panelReducer(emptyPanel, { type: "type", path: "/a", draft: "4" });
  expect(typed.drafts).toEqual({ "/a": "4" });
  expect(panelReducer(typed, { type: "putBack", path: "/a" }).drafts).toEqual({});
});

test("a draft becomes a value of its field's kind, and an unfinished number none", () => {
  expect(valueOfDraft("number", "4.5")).toBe(4.5);
  expect(valueOfDraft("number", "")).toBeNull();
  expect(valueOfDraft("number", "-")).toBeNull();
  expect(valueOfDraft("boolean", true)).toBe(true);
  expect(valueOfDraft("string", "x")).toBe("x");
});

test("a null value is edited as text", () => {
  expect(kindOf({ path: "/a", original: null, value: null })).toBe("string");
});

test("the filter matches labels without regard to case, and an empty filter matches all", () => {
  expect(matches("tokens.json#size-radius-ctl › value", "RADIUS")).toBe(true);
  expect(matches("anything", "  ")).toBe(true);
  expect(matches("anything", "else")).toBe(false);
});
