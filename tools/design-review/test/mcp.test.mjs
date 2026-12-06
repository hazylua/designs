// Tests of the MCP server's answers, without a running server. Run from the repository's root:
//   node --test tools/design-review/test/*.test.mjs
import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import { test } from "node:test";
import { historyFile, readHistory, readPair } from "../candidate.mjs";
import { answerMcp } from "../mcp.mjs";

const deps = { screen: (id) => `http://127.0.0.1:5311/#s/${id}`, listSessions: () => [] };
let next = 1;
const call = (method, params) => answerMcp({ jsonrpc: "2.0", id: next++, method, ...(params ? { params } : {}) }, deps);
const tool = async (name, args) => (await call("tools/call", { name, arguments: args })).result;

test("initialize answers with the client's protocol version when it is supported, and the tools capability", async () => {
  const { result } = await call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  assert.equal(result.protocolVersion, "2025-06-18");
  assert.ok(result.capabilities.tools);
  assert.match(result.instructions, /get_manifest/);
  assert.equal((await call("initialize", { protocolVersion: "1999-01-01" })).result.protocolVersion, "2025-11-25");
});

test("a notification gets no answer, and an unknown method an error", async () => {
  assert.equal(await answerMcp({ jsonrpc: "2.0", method: "notifications/initialized" }, deps), null);
  assert.equal((await call("resources/list")).error.code, -32601);
  assert.equal((await answerMcp({ id: 1, method: "ping" }, deps)).error.code, -32600);
});

test("tools/list offers the system's questions and the review tools, each with an input schema", async () => {
  const { tools } = (await call("tools/list")).result;
  const names = tools.map((t) => t.name);
  for (const n of ["get_manifest", "get_component", "find_patterns", "validate_interface", "resolve_interface", "propose_pair", "await_verdict", "get_session"]) assert.ok(names.includes(n), n);
  for (const t of tools) assert.equal(t.inputSchema.type, "object", t.name);
  assert.ok(tools.find((t) => t.name === "get_component").inputSchema.properties.system);
});

test("a question is answered with structured content, and a wrong input as a tool error", async () => {
  const ok = await tool("get_component", { name: "dot" });
  assert.equal(ok.structuredContent.definition.name, "dot");
  assert.equal(JSON.parse(ok.content[0].text).file, "components/dot.json");
  const wrong = await tool("get_component", { name: "color-picker" });
  assert.equal(wrong.isError, true);
  assert.match(wrong.content[0].text, /not in components/);
  assert.equal((await tool("get_component", { name: "dot", system: "nope" })).isError, true);
  assert.equal((await call("tools/call", { name: "no_such_tool" })).error.code, -32602);
});

test("propose_pair refuses a pair without the shape, and shows nothing when a candidate fails the check", async () => {
  assert.equal((await tool("propose_pair", { prompt: "", candidates: {} })).isError, true);
  const { candidates } = readPair("control-corners.json");
  const broken = { by: "test-model", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: "round" }] };
  const out = await tool("propose_pair", { prompt: "Corners", candidates: { a: candidates.a, b: broken } });
  assert.equal(out.structuredContent.shown, false);
  assert.equal(out.structuredContent.checks.a.passed, true);
  assert.equal(out.structuredContent.checks.b.passed, false);
});

test("a shown pair opens a round marked as proposed, and await_verdict waits, then returns the verdict", async () => {
  const { candidates } = readPair("control-corners.json");
  const shown = (await tool("propose_pair", { prompt: "Corners from a test", candidates })).structuredContent;
  try {
    assert.equal(shown.shown, true);
    assert.equal(shown.round, 1);
    assert.match(shown.screen, /#s\//);
    const h = readHistory(shown.session);
    assert.equal(h.rounds[0].pair, null);
    assert.equal((await tool("propose_pair", { prompt: "Again", candidates, session: shown.session })).isError, true, "a second pair waits for the verdict");
    assert.equal((await tool("await_verdict", { session: shown.session, wait: 0 })).structuredContent.status, "pending");
  } finally {
    if (existsSync(historyFile(shown.session))) rmSync(historyFile(shown.session));
  }
});
