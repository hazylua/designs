// A stand-in agent for the browser tests: answers one request by proposing a fixed pair over MCP, as any agent would,
// to show the app starts agents from a command alone. Usage: node fake-agent.mjs <mcpUrl> <session>
const [url, session] = process.argv.slice(2);
const corners = (px) => [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: px, unit: "px" } }];
const response = await fetch(url, {
  method: "POST",
  headers: { accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": "2025-11-25" },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: "propose_pair",
      arguments: {
        session,
        prompt: "Corners from the test agent",
        candidates: { a: { by: "test-agent", tokens: corners(3) }, b: { by: "test-agent", tokens: corners(5) } },
      },
    },
  }),
});
const answer = await response.json();
if (!answer.result?.structuredContent?.shown) {
  console.error(JSON.stringify(answer));
  process.exit(1);
}
