import { describe, expect, test } from "vitest";
import { DEFAULT_CONFIG } from "../palettes/index.ts";
import { configFromHash, configFromState, editorReducer, hashFromConfig, overridesFromConfig, stateFromConfig } from "./state.ts";

describe("editor state", () => {
  test("the defaults round-trip through the form unchanged", () => {
    expect(configFromState(stateFromConfig(DEFAULT_CONFIG))).toEqual(DEFAULT_CONFIG);
    expect(overridesFromConfig(configFromState(stateFromConfig(DEFAULT_CONFIG)))).toEqual({});
    expect(hashFromConfig(DEFAULT_CONFIG)).toBe("");
  });

  test("a change reaches the config and only the change goes in the address", () => {
    const state = editorReducer(stateFromConfig(DEFAULT_CONFIG), { type: "setPalette", name: "primary", field: "source", value: "#2a78d6" });
    const config = configFromState(state);
    expect(overridesFromConfig(config)).toEqual({ palettes: { primary: { source: "#2a78d6" } } });
    expect(configFromHash(hashFromConfig(config))).toEqual(config);
  });

  test("an emptied required number becomes NaN for the engine to report, not a guess", () => {
    const state = editorReducer(stateFromConfig(DEFAULT_CONFIG), { type: "setPalette", name: "danger", field: "bandMin", value: "" });
    expect(configFromState(state).palettes["danger"]?.hueBand?.[0]).toBeNaN();
  });

  test("broken JSON in roles and checks keeps the last good value and shows the error", () => {
    const state = editorReducer(stateFromConfig(DEFAULT_CONFIG), { type: "setAdvanced", value: "{" });
    expect(state.advancedError).not.toBeNull();
    expect(configFromState(state).roles).toEqual(DEFAULT_CONFIG.roles);
  });

  test("a broken address gives the defaults", () => {
    expect(configFromHash("#%7Bnot-json")).toEqual(DEFAULT_CONFIG);
    expect(configFromHash("#null")).toEqual(DEFAULT_CONFIG);
  });

  test("reset returns to the defaults", () => {
    const changed = editorReducer(stateFromConfig(DEFAULT_CONFIG), { type: "setTones", value: "0, 50, 100" });
    expect(configFromState(editorReducer(changed, { type: "reset" }))).toEqual(DEFAULT_CONFIG);
  });
});
