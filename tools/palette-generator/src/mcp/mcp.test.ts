import { describe, expect, test } from "vitest";
import { OPERATIONS } from "../api/index.ts";
import { respondToMcp } from "./index.ts";

type RpcResponse = { result?: Record<string, unknown>; error?: { code: number; message: string } };

async function rpc(method: string, params?: unknown, id = 1): Promise<RpcResponse> {
  const response = await respondToMcp(
    new Request("http://x/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    }),
  );
  expect(response.headers.get("content-type")).toContain("application/json");
  return (await response.json()) as RpcResponse;
}

describe("MCP server", () => {
  test("initializes without a session", async () => {
    const r = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
    expect(r.result?.["serverInfo"]).toMatchObject({ name: "palette-generator" });
    expect(r.result?.["instructions"]).toContain("generatePalettes");
  });

  test("lists one tool per API operation, with input and output schemas", async () => {
    const r = await rpc("tools/list");
    const tools = r.result?.["tools"] as { name: string; inputSchema: object; outputSchema: object; annotations: object }[];
    expect(tools.map((t) => t.name)).toEqual(OPERATIONS.map((o) => o.name));
    for (const tool of tools) {
      expect(tool.inputSchema).toMatchObject({ type: "object" });
      expect(tool.outputSchema).toMatchObject({ type: "object" });
      expect(tool.annotations).toMatchObject({ readOnlyHint: true });
    }
  });

  test("generatePalettes returns structured content, failed checks included", async () => {
    const r = await rpc("tools/call", { name: "generatePalettes", arguments: { palettes: { primary: { source: "#c2570c" } } } });
    expect(r.result?.["isError"]).toBeFalsy();
    expect(r.result?.["structuredContent"]).toMatchObject({ validation: { passed: false } });
  });

  test("a config the generator can't use is a tool error with the engine's code", async () => {
    const r = await rpc("tools/call", { name: "generatePalettes", arguments: { palettes: { secondary: { from: "nope" } } } });
    expect(r.result?.["isError"]).toBe(true);
    expect(JSON.stringify(r.result?.["content"])).toContain("unknown-palette");
  });

  test("arguments that don't match the schema are rejected", async () => {
    const r = await rpc("tools/call", { name: "measureContrast", arguments: { foreground: "#000" } });
    expect(r.error ?? r.result?.["isError"]).toBeTruthy();
  });
});
