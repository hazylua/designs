// A stand-in agent for the browser tests: answers one request by proposing a fixed session over MCP, as any agent
// would, to show the app starts agents from a command alone. Usage: node fake-agent.mjs <mcpUrl> <session>
const [url, session] = process.argv.slice(2);
const token = (name, px) => [{ file: "tokens.json", token: name, $value: { value: px, unit: "px" } }];
const pair = (prompt, name, a, b) => ({
  prompt,
  candidates: { a: { by: "test-agent", tokens: token(name, a) }, b: { by: "test-agent", tokens: token(name, b) } },
});
const response = await fetch(url, {
  method: "POST",
  headers: { accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": "2025-11-25" },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: "propose_session",
      arguments: {
        session,
        title: "Corners from the test agent",
        rounds: [pair("Control corners", "size-radius-ctl", 3, 5), pair("Speech bubble corners", "size-radius-bubble", 10, 14)],
      },
    },
  }),
});
const answer = await response.json();
if (!answer.result?.structuredContent?.shown) {
  console.error(JSON.stringify(answer));
  process.exit(1);
}
