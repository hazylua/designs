import { describe, expect, test } from "vitest";
import { buildOpenApi, OPERATIONS, respondToApi } from "./index.ts";
import { paletteResult } from "./wire.ts";

const SAMPLE_INPUTS: Record<string, unknown> = {
  measureContrast: { foreground: "#000", background: "#fff" },
  measureDistance: { a: "#f00", b: "#0f0" },
  simulateColorVision: { color: "#f00" },
};

const call = async (path: string, init?: RequestInit & { query?: string }) => {
  const response = await respondToApi(new Request(`http://x/api/${path}${init?.query ?? ""}`, init), path);
  return { status: response.status, body: (await response.json()) as Record<string, unknown>, headers: response.headers };
};
const post = (path: string, body: unknown) => call(path, { method: "POST", body: JSON.stringify(body) });

describe("HTTP API", () => {
  test("generate takes overrides by POST and matches the response schema", async () => {
    const { status, body } = await post("generate", { palettes: { primary: { source: "#2a78d6" } } });
    expect(status).toBe(200);
    expect(paletteResult.safeParse(body).success).toBe(true);
  });

  test("generate takes the same config as JSON in a GET parameter", async () => {
    const config = JSON.stringify({ palettes: { primary: { source: "#2a78d6" } } });
    const viaGet = await call("generate", { query: `?config=${encodeURIComponent(config)}` });
    const viaPost = await post("generate", JSON.parse(config));
    expect(viaGet.body).toEqual(viaPost.body);
  });

  test("an empty body generates the defaults", async () => {
    const { status, body } = await call("generate", { method: "POST" });
    expect(status).toBe(200);
    expect(body["validation"]).toMatchObject({ passed: true });
  });

  test("the response schema accepts what every operation returns", () => {
    const failing = OPERATIONS.filter((op) => {
      const result = op.run(op.input.parse(SAMPLE_INPUTS[op.name] ?? {}));
      return !result.ok || !op.output.safeParse(result.value).success;
    });
    expect(failing.map((op) => op.name)).toEqual([]);
  });

  test("a config the generator can't use is 422 with the engine's code", async () => {
    const { status, body } = await post("generate", { palettes: { secondary: { from: "nope" } } });
    expect(status).toBe(422);
    expect(body).toEqual({ error: { code: "unknown-palette", detail: { name: "nope", referencedBy: "secondary" } } });
  });

  test("a misspelled field is 400 and names the path", async () => {
    const { status, body } = await post("generate", { palettes: { primary: { sorce: "#fff" } } });
    expect(status).toBe(400);
    expect(JSON.stringify(body)).toContain("palettes.primary");
  });

  test("a body that is not JSON is 400", async () => {
    expect((await call("generate", { method: "POST", body: "{" })).status).toBe(400);
  });

  test("an unknown operation is 404 and lists the real ones", async () => {
    const { status, body } = await call("nope");
    expect(status).toBe(404);
    expect(JSON.stringify(body)).toContain("generate");
  });

  test("other methods are 405; OPTIONS answers CORS preflight", async () => {
    expect((await call("generate", { method: "DELETE" })).status).toBe(405);
    const raw = await respondToApi(new Request("http://x/api/contrast", { method: "OPTIONS" }), "contrast");
    expect(raw.status).toBe(204);
    expect(raw.headers.get("access-control-allow-origin")).toBe("*");
  });

  test("contrast, distance and simulate normalize colors and answer by GET", async () => {
    expect((await call("contrast", { query: "?foreground=%23000&background=FFF" })).body).toMatchObject({
      foreground: "#000000",
      background: "#ffffff",
      ratio: 21,
    });
    const distance = await call("distance", { query: "?a=%23b3261e&b=%23835a00" });
    expect(Object.keys(distance.body["distance"] as object)).toEqual(["typical", "protanopia", "deuteranopia", "tritanopia"]);
    expect((await call("simulate", { query: "?color=%23808080" })).status).toBe(200);
    expect((await post("contrast", { foreground: "red", background: "#fff" })).body).toMatchObject({ error: { code: "invalid-color" } });
  });
});

describe("openapi.json", () => {
  test("describes every operation by GET and POST under the given server", () => {
    const doc = buildOpenApi("/designs/tools/palette-generator/");
    expect(doc["servers"]).toEqual([{ url: "/designs/tools/palette-generator" }]);
    const paths = doc["paths"] as Record<string, Record<string, { operationId: string }>>;
    for (const op of OPERATIONS) {
      expect(paths[`/api/${op.path}`]?.["post"]?.operationId).toBe(op.name);
      expect(paths[`/api/${op.path}`]?.["get"]).toBeDefined();
    }
  });
});
