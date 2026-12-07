import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { argsFor, PRESETS, quoteForCmd } from "./rules.ts";
import { readAgents } from "./store.ts";

const context = { session: "2026-12-06-x", mcpUrl: "http://127.0.0.1:5311/mcp", mcpConfig: "/tmp/mcp.json", instructions: "Do it" };

test("without a config file the presets are the agents", () => {
  const read = readAgents();
  expect(read.ok && Object.keys(read.value)).toContain("claude");
});

afterEach(() => {
  delete process.env["DESIGN_REVIEW_AGENTS"];
});

test("every placeholder in an agent's arguments is filled, and other text is left as written", () => {
  const agent = { label: "X", command: "x", args: ["--server={mcpUrl}", "{session}", "{instructions}", "{other}"], stdin: false };
  expect(argsFor(agent, context)).toEqual(["--server=http://127.0.0.1:5311/mcp", "2026-12-06-x", "Do it", "{other}"]);
});

test("the Claude Code preset reads its instructions from input and may use only this app's MCP tools", () => {
  const claude = PRESETS["claude"];
  expect(claude?.stdin).toBe(true);
  expect(argsFor(claude ?? { label: "", command: "", args: [], stdin: false }, context)).toEqual(
    expect.arrayContaining(["-p", "--mcp-config", "/tmp/mcp.json", "--strict-mcp-config", "--allowedTools", "mcp__design-review"]),
  );
});

test("an argument cmd.exe would split or expand is quoted", () => {
  expect(quoteForCmd("plain")).toBe("plain");
  expect(quoteForCmd("C:\\Users\\Ana Paula\\mcp.json")).toBe('"C:\\Users\\Ana Paula\\mcp.json"');
  expect(quoteForCmd('say "hi" 100%')).toBe('"say ""hi"" 100%%"');
  expect(quoteForCmd("")).toBe('""');
});

test("a config file adds agents to the presets, and a missing or broken one is reported, not ignored", () => {
  const dir = mkdtempSync(join(tmpdir(), "agents-"));
  const file = join(dir, "agents.json");
  process.env["DESIGN_REVIEW_AGENTS"] = file;
  expect(readAgents()).toMatchObject({ ok: false, error: expect.stringContaining("does not exist") });
  writeFileSync(file, JSON.stringify({ agents: { mine: { label: "Mine", command: "mine" } } }));
  const read = readAgents();
  expect(read.ok && Object.keys(read.value)).toEqual(["claude", "mine"]);
  writeFileSync(file, JSON.stringify({ agents: { Mine: { command: "" } } }));
  expect(readAgents().ok).toBe(false);
});
