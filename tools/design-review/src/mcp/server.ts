// The tool's MCP server: how an agent reads a design system and proposes a review session's rounds.
// Streamable HTTP, stateless: each request builds a fresh server and gets one JSON answer, with no session and no
// event stream. Two kinds of tools:
//   - a system's questions: each operation its tools/query.mjs lists, answered in a fresh process per call so the
//     answer follows the files as they are now. Each takes an optional `system`, the folder in systems/.
//   - the review: await_request, propose_session, say, get_session. They read and write the same history files as
//     the screen.
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { planSchema } from "../candidates/index.ts";
import { agentSay, awaitRequest, listSessions, proposeSession, sessionDetails, SESSION_ID, type SessionError } from "../sessions/index.ts";
import { issuesOf } from "../shared/issues.ts";
import type { Result } from "../shared/result.ts";
import { query, queryOperations, querySystems, type QueryOperation } from "../systems/index.ts";

const LONGEST_WAIT = 50; // seconds; under the request timeouts clients commonly use, so a wait ends before the client gives up
const DEFAULT_SYSTEM = "self";

const INSTRUCTIONS = [
  "Reads the design systems in this repository and lets a person judge pairs of design candidates.",
  "Before writing an interface: get_manifest, then find_patterns for the requirement, then get_pattern and get_component for what you choose. Name only what the manifest lists; never invent a token, component, variant or value.",
  "Write the interface (schemas/interface.schema.json): names, picks, states, inputs and words only. Record a departure from a SHOULD rule under deviations with its reason; a MUST cannot be departed from. A requirement the system cannot meet goes under unsupported with its reason, never into an improvised value.",
  "validate_interface until ok is true; resolve_interface explains any value.",
  "A person asks for review sessions on the review screen, each with a theme: await_request waits for such a request and gives you its session. Answer it with propose_session: a title and the session's rounds, each a pair of two candidates (component files, token changes, palette changes) for one prompt. The person picks A or B, keeps the system as it is, or retries a round with a reason; retried rounds come back later as a follow-up session whose request lists them with their reasons. A request can end with references, views the person picked in the gallery (a component or an example screen, each with its file): the request is about them.",
  "Every candidate must pass the system's check first; when one fails, nothing is shown and its problems come back to you. When the system cannot meet the request, say with give_up true instead.",
].join(" ");

/** What only the app knows: the screen's address for a session, and a refusal's words. */
export type McpDeps = { screenOf: (session: string) => string; describe: (error: SessionError) => string };

type Answer = Result<unknown, string>;
type ToolEntry = { tool: Tool; call: (args: Record<string, unknown>) => Promise<Answer> };

const session = z.string().regex(SESSION_ID, "a session id, as await_request gives it");

const proposeInput = z.strictObject({
  session: session.optional().describe("The session whose request this answers, as await_request gives it. Without one, starts a new session."),
  system: planSchema.shape.system
    .default(DEFAULT_SYSTEM)
    .describe(`The design system's folder in systems/. Default ${DEFAULT_SYSTEM}; with a session, the session's.`),
  title: planSchema.shape.title.describe("The session's name, in a few words."),
  prompt: planSchema.shape.prompt.optional().describe("The theme. With a session, the person's request is kept as it is and this is ignored."),
  rounds: planSchema.shape.rounds.describe(
    "The rounds, in the order the person sees them: each { prompt, show?, candidates: { a, b } }, a candidate being { by, note?, files?, tokens? } as plan.schema.json gives it, `by` naming the model that made it. One round per thing to decide; each candidate is tried alone on the system as it is now.",
  ),
});
const requestInput = z.strictObject({
  agent: z.string().trim().min(1).max(80).describe("Who is asking, such as your product's or model's name: the screen shows it as connected and working."),
  wait: z.number().min(0).max(LONGEST_WAIT).default(LONGEST_WAIT),
});
const sayInput = z.strictObject({
  session,
  agent: z.string().trim().min(1).max(80).describe("Who is speaking, as in await_request."),
  text: z.string().trim().min(1).max(10_000).describe("What to tell the person, in their language."),
  give_up: z
    .boolean()
    .default(false)
    .describe("True when you cannot meet the open request with the system: it is given back, and the person decides what next."),
});
const sessionInput = z.strictObject({ session: session.optional() });

const inputSchemaOf = (schema: z.ZodType): Tool["inputSchema"] => {
  const { $schema: _, ...rest } = z.toJSONSchema(schema, { io: "input" }) as Tool["inputSchema"] & { $schema?: string };
  return rest;
};

/** Runs a review tool: parses its input with `schema`, then answers with `run`'s result. */
function reviewTool<S extends z.ZodType>(
  deps: McpDeps,
  tool: Omit<Tool, "inputSchema">,
  schema: S,
  run: (input: z.infer<S>) => Promise<Result<unknown, SessionError>> | Result<unknown, SessionError>,
): ToolEntry {
  return {
    tool: { ...tool, inputSchema: inputSchemaOf(schema) },
    call: async (args) => {
      const input = schema.safeParse(args);
      if (!input.success) return { ok: false, error: issuesOf(input.error).join("; ") };
      const out = await run(input.data);
      return out.ok ? out : { ok: false, error: deps.describe(out.error) };
    },
  };
}

function reviewTools(deps: McpDeps): ToolEntry[] {
  return [
    reviewTool(
      deps,
      {
        name: "propose_session",
        description:
          "Shows a person a review session: its rounds, each two candidates for one prompt, side by side on the review screen. A candidate is data: whole files (components/<name>.json, palettes.json, or examples/<name>.interface.json for a whole screen) and token value changes ({file, token, $value}). Each candidate is tried alone on a copy of the system and must pass the system's check: when any fails, nothing is shown and every check comes back, by round. Picks are committed one by one as the person makes them, so two rounds that change the same value replace each other: give each round its own values.",
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      },
      proposeInput,
      async ({ session: id, system, title, prompt, rounds }) => {
        const by = rounds[0]?.candidates.a.by ?? "an agent";
        const out = await proposeSession({ system, title, prompt: prompt ?? title, rounds }, id, by);
        if (!out.ok) return out;
        if (!out.value.shown || !out.value.session)
          return { ok: true, value: { ...out.value, note: "Not shown: fix each failing candidate and propose the session again." } };
        return { ok: true, value: { ...out.value, screen: deps.screenOf(out.value.session) } };
      },
    ),
    reviewTool(
      deps,
      {
        name: "await_request",
        description: `Waits up to \`wait\` seconds (at most ${LONGEST_WAIT}) for a person to ask for a review session on the review screen, one any connected agent may answer, and takes the request for you. Returns { request: null } when none came (call again), or the session, its system, the request and, for a follow-up, the session it follows. Read get_session for a follow-up's earlier rounds and their reasons, then answer with propose_session on that session, or say with give_up.`,
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      },
      requestInput,
      async ({ agent, wait }) => {
        const taken = await awaitRequest(agent, wait);
        return { ok: true, value: taken ? { ...taken, screen: deps.screenOf(taken.session) } : { request: null } };
      },
    ),
    reviewTool(
      deps,
      {
        name: "say",
        description:
          "Adds your words to a session's lines in the chat on the review screen. With give_up true, also gives back the open request you cannot meet, with the words as the reason; the person then asks again or drops the session.",
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      },
      sayInput,
      ({ session: id, agent, text, give_up }) => agentSay(id, agent, text, give_up),
    ),
    reviewTool(
      deps,
      {
        name: "get_session",
        description:
          "A session's whole history (each round's candidates, checks, verdict, reason, tweaks and commit), what its picks changed, and for a follow-up the session it follows, whose retried rounds it makes again. Without a session, every session with its theme and state.",
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      sessionInput,
      ({ session: id }) => {
        if (!id) return { ok: true, value: { sessions: listSessions() } };
        const details = sessionDetails(id);
        return details.ok ? { ok: true, value: { ...details.value, screen: deps.screenOf(id) } } : details;
      },
    ),
  ];
}

/** Every operation of the first system's query module, as tools. Listed once: the operations are code, not data. */
let queryTools: Promise<ToolEntry[]> | null = null;
function systemTools(): Promise<ToolEntry[]> {
  queryTools ??= (async () => {
    const names = querySystems();
    const first = names.includes(DEFAULT_SYSTEM) ? DEFAULT_SYSTEM : names[0];
    if (!first) return [];
    const operations = await queryOperations(first);
    return operations.map((op: QueryOperation) => ({
      tool: {
        name: op.name,
        description: op.description,
        inputSchema: {
          ...op.input,
          properties: { ...op.input.properties, system: { enum: names, description: `The design system, a folder in systems/. Default ${first}.` } },
        },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      call: async ({ system = first, ...input }) => {
        if (typeof system !== "string" || !names.includes(system)) return { ok: false, error: `${String(system)} is not a system: ${names.join(", ")}` };
        return query(system, op.name, input);
      },
    }));
  })();
  return queryTools;
}

async function createServer(deps: McpDeps): Promise<Server> {
  const server = new Server(
    { name: "design-review", title: "Design review", version: "2.0.0" },
    { capabilities: { tools: { listChanged: false } }, instructions: INSTRUCTIONS },
  );
  const tools = [...(await systemTools()), ...reviewTools(deps)];
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: tools.map((t) => t.tool) }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }): Promise<CallToolResult> => {
    const entry = tools.find((t) => t.tool.name === params.name);
    if (!entry) throw new McpError(ErrorCode.InvalidParams, `unknown tool ${params.name}`);
    try {
      const out = await entry.call(params.arguments ?? {});
      if (!out.ok) return { isError: true, content: [{ type: "text", text: out.error }] };
      return { content: [{ type: "text", text: JSON.stringify(out.value) }], structuredContent: out.value as Record<string, unknown> };
    } catch (e) {
      return { isError: true, content: [{ type: "text", text: (e as Error).message }] };
    }
  });
  return server;
}

/** Answers one MCP request (JSON-RPC over Streamable HTTP). */
export async function respondToMcp(request: Request, deps: McpDeps): Promise<Response> {
  const server = await createServer(deps);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request);
}
