// An MCP server over Streamable HTTP whose tools are the API's operations. Stateless: every request builds a fresh
// server and answers with plain JSON (no session, no event stream), so it runs on any host that can answer a fetch,
// a Worker included, and needs nothing kept between requests. Leaving out sessionIdGenerator is what makes it stateless.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { CORS_HEADERS, OPERATIONS } from "../api/index.ts";
import { GENERATOR_VERSION } from "../palettes/index.ts";

const INSTRUCTIONS = [
  "Generates and checks color palettes for the Self design system. Colors are computed in HCT (Material's hue, chroma, tone; tone is CIE L*), so a role defined as palette P at tone T has predictable contrast for any source color.",
  'Start with generatePalettes and an empty object to see the defaults, then pass only what you change, for example {"palettes":{"primary":{"source":"#2a78d6"}}}.',
  "Read validation.passed and the failed results (ok: false) to see what a palette breaks; getDefaults shows every setting you can change.",
  "measureContrast, measureDistance and simulateColorVision check single colors.",
].join(" ");

function createServer(): McpServer {
  const server = new McpServer({ name: "palette-generator", title: "Palette generator", version: GENERATOR_VERSION }, { instructions: INSTRUCTIONS });
  for (const op of OPERATIONS) {
    server.registerTool(
      op.name,
      {
        title: op.title,
        description: op.description,
        inputSchema: op.input,
        outputSchema: op.output,
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      (input: unknown) => {
        const result = op.run(input);
        if (!result.ok) return { isError: true, content: [{ type: "text" as const, text: JSON.stringify({ error: result.error }) }] };
        return { content: [{ type: "text" as const, text: JSON.stringify(result.value) }], structuredContent: result.value as Record<string, unknown> };
      },
    );
  }
  return server;
}

/** Answers one MCP request (JSON-RPC over Streamable HTTP, POST). */
export async function respondToMcp(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  await server.connect(transport);
  const response = await transport.handleRequest(request);
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  headers.set("access-control-expose-headers", "mcp-session-id, mcp-protocol-version");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
