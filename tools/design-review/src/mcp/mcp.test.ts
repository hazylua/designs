import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { readPair } from "../candidates/index.ts";
import { toolDir } from "../shared/repo.ts";
import { respondToMcp } from "./index.ts";

const deps = { screenOf: (id: string) => `http://127.0.0.1:5311/sessions/${id}`, describe: (e: { code: string }) => e.code };
const VERSION = "2025-06-18";
let next = 1;

type RpcAnswer = { result?: Record<string, unknown>; error?: { code: number; message: string } };

async function rpc(method: string, params?: unknown, version: string | null = VERSION): Promise<RpcAnswer> {
  const headers: Record<string, string> = { accept: "application/json, text/event-stream", "content-type": "application/json" };
  if (version) headers["mcp-protocol-version"] = version;
  const response = await respondToMcp(
    new Request("http://127.0.0.1:5311/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: next++, method, ...(params ? { params } : {}) }),
    }),
    deps,
  );
  return (await response.json()) as RpcAnswer;
}

type ToolResult = { isError?: boolean; content: Array<{ type: string; text: string }>; structuredContent?: Record<string, unknown> };
const tool = async (name: string, args: unknown): Promise<ToolResult> => (await rpc("tools/call", { name, arguments: args })).result as unknown as ToolResult;
const structured = <T>(r: ToolResult): T => r.structuredContent as unknown as T;

const corners = () => {
  const read = readPair("control-corners.json");
  if (!read.ok) throw new Error(read.error);
  return read.value.candidates;
};
const historyFile = (id: string) => join(toolDir, "history", `${id}.json`);

const init = (protocolVersion: string) => rpc("initialize", { protocolVersion, capabilities: {}, clientInfo: { name: "test", version: "1" } }, null);

describe("the MCP server", () => {
  test("answers initialize with the client's protocol version when it is supported, and the tools capability", async () => {
    const { result } = await init("2025-06-18");
    expect(result?.["protocolVersion"]).toBe("2025-06-18");
    expect(result?.["capabilities"]).toMatchObject({ tools: {} });
    expect(result?.["instructions"]).toMatch(/get_manifest/);
    const other = await init("1999-01-01");
    expect(other.result?.["protocolVersion"]).not.toBe("1999-01-01");
  });

  test("lists the system's questions and the review tools, each with an object input schema", async () => {
    const { result } = await rpc("tools/list");
    const tools = result?.["tools"] as Array<{ name: string; inputSchema: { type: string; properties?: Record<string, unknown> } }>;
    const names = tools.map((t) => t.name);
    for (const n of [
      "get_manifest",
      "get_component",
      "find_patterns",
      "validate_interface",
      "resolve_interface",
      "propose_pair",
      "await_verdict",
      "await_request",
      "say",
      "get_session",
    ])
      expect(names).toContain(n);
    for (const t of tools) expect({ name: t.name, type: t.inputSchema.type }).toEqual({ name: t.name, type: "object" });
    expect(tools.find((t) => t.name === "get_component")?.inputSchema.properties?.["system"]).toBeDefined();
  });

  test("answers a question with structured content, and a wrong input or system as a tool error", async () => {
    const found = await tool("get_component", { name: "dot" });
    expect(structured<{ definition: { name: string } }>(found).definition.name).toBe("dot");
    expect(JSON.parse(found.content[0]?.text ?? "{}").file).toBe("components/dot.json");
    const wrong = await tool("get_component", { name: "color-picker" });
    expect(wrong.isError).toBe(true);
    expect(wrong.content[0]?.text).toMatch(/not in components/);
    expect((await tool("get_component", { name: "dot", system: "nope" })).isError).toBe(true);
  });

  test("an unknown tool is a protocol error", async () => {
    const answer = await rpc("tools/call", { name: "no_such_tool", arguments: {} });
    expect(answer.error?.code).toBe(-32602);
  });

  test("propose_pair refuses a pair without the shape", async () => {
    expect((await tool("propose_pair", { prompt: "", candidates: {} })).isError).toBe(true);
  });

  test("propose_pair shows nothing when a candidate fails the check", async () => {
    const broken = { by: "test-model", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: "round" }] };
    const out = structured<{ shown: boolean; checks: Record<string, { passed: boolean }> }>(
      await tool("propose_pair", { prompt: "Corners", candidates: { a: corners().a, b: broken } }),
    );
    expect(out.shown).toBe(false);
    expect(out.checks["a"]?.passed).toBe(true);
    expect(out.checks["b"]?.passed).toBe(false);
  });

  test("a shown pair opens a round with no pair file, waits for its verdict, and holds back a second pair", async () => {
    const shown = structured<{ shown: boolean; session: string; round: number; screen: string }>(
      await tool("propose_pair", { prompt: "Corners from a test", candidates: corners() }),
    );
    try {
      expect(shown.shown).toBe(true);
      expect(shown.round).toBe(1);
      expect(shown.screen).toMatch(/\/sessions\//);
      const details = structured<{ history: { rounds: Array<{ pair: string | null }> } }>(await tool("get_session", { session: shown.session }));
      expect(details.history.rounds[0]?.pair).toBeNull();
      expect((await tool("propose_pair", { prompt: "Again", candidates: corners(), session: shown.session })).isError).toBe(true);
      expect(structured<{ status: string }>(await tool("await_verdict", { session: shown.session, wait: 0 })).status).toBe("pending");
    } finally {
      if (shown.session && existsSync(historyFile(shown.session))) rmSync(historyFile(shown.session));
    }
  });
});
