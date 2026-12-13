import { describe, expect, test } from "vitest";
import { drawView, fileOf, galleryOf, referencesFor, requestWithReferences } from "./index.ts";
import { hrefOf, viewFromSearch, withoutReference, withReference } from "./rules.ts";

const chip = { system: "self", kind: "component", name: "chip" } as const;
const alerts = { system: "self", kind: "screen", name: "alert-settings" } as const;

describe("references", () => {
  test("a view's address opens it again, and an address that names no view opens the grid", () => {
    expect(hrefOf(chip)).toBe("/gallery?view=self/component/chip");
    expect(viewFromSearch(new URL(hrefOf(alerts), "http://x").search)).toEqual(alerts);
    for (const search of ["", "?view=self/component", "?view=self/token/chip", "?view=self/component/Chip", "?view=self/component/chip/x"])
      expect(viewFromSearch(search)).toBeNull();
  });

  test("each kind of view names its file", () => {
    expect(fileOf(chip)).toBe("systems/self/components/chip.json");
    expect(fileOf(alerts)).toBe("systems/self/examples/alert-settings.interface.json");
  });

  test("a view is added once, in the order added, and taken out alone", () => {
    const refs = withReference(withReference(withReference([], chip), alerts), { ...chip });
    expect(refs).toEqual([chip, alerts]);
    expect(withoutReference(refs, chip)).toEqual([alerts]);
  });

  test("a request lists its system's references with their files, after the person's words", () => {
    const refs = referencesFor([chip, { system: "other", kind: "component", name: "x" }, alerts], "self");
    expect(requestWithReferences("Make these quieter", refs)).toBe(
      "Make these quieter\n\nThe person picked these views in the gallery as references; the request is about them:\n" +
        "- component chip (systems/self/components/chip.json)\n- screen alert-settings (systems/self/examples/alert-settings.interface.json)",
    );
    expect(requestWithReferences("Make these quieter", [])).toBe("Make these quieter");
  });
});

describe("the gallery", () => {
  test("lists every component and each example screen that has a resolved file", () => {
    const gallery = galleryOf("self");
    if (!gallery.ok) throw new Error(gallery.error.code);
    const names = gallery.value.views.map((v) => `${v.kind}/${v.name}`);
    expect(names).toContain("component/chip");
    expect(names).toContain("screen/alert-settings");
    expect(gallery.value.views.find((v) => v.name === "chip")?.description).toMatch(/short word/);
  });

  test("draws a component and a screen, and refuses what the system does not have", async () => {
    const drawn = await drawView(chip);
    expect(drawn.ok && drawn.value.html.includes("<html")).toBe(true);
    const sample = await drawView(chip, true);
    expect(sample.ok && sample.value.html.includes('class="sample')).toBe(true);
    expect(sample.ok && sample.value.html.includes("<main>")).toBe(false);
    const screen = await drawView(alerts);
    expect(screen.ok && screen.value.html.length > 0).toBe(true);
    expect(await drawView({ system: "self", kind: "component", name: "nope" })).toEqual({
      ok: false,
      error: { code: "not-a-view", kind: "component", name: "nope" },
    });
    expect(galleryOf("nope")).toEqual({ ok: false, error: { code: "not-a-system", system: "nope" } });
  });
});
