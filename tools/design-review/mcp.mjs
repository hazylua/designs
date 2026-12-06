// The review tool's MCP server: how an agent reads a design system, proposes pairs of candidates and reads the verdicts.
// Served by review.mjs at /mcp. Tooling, not part of any definition: plain Node 22.18 or later, no dependencies.
//
// Streamable HTTP, stateless: each POST carries one JSON-RPC message and gets one JSON answer, with no session and no
// event stream, as the palette generator's server does. The protocol needed here is three methods (initialize,
// tools/list, tools/call) and ping, so it is written out rather than taken from the MCP SDK, which would give this
// tool its first dependency.
//
// Two kinds of tools:
//   - a system's questions: each operation its tools/query.mjs lists, run in a fresh process per call so the answer
//     follows the files as they are now. They take an optional `system`, the folder in systems/.
//   - the review: propose_pair, await_verdict, get_session. They read and write the same history files as the screen.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { repo, resolveSystem } from "../preview.mjs";
import { SIDES, discard, historyDir, keptState, merge, newHistory, openRound, pairProblems, readHistory, sessionId, systemDir, tryChanges, tweaked, writeHistory } from "./candidate.mjs";

const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const LONGEST_WAIT = 50; // seconds; under the request timeouts clients commonly use, so a wait ends before the client gives up

const INSTRUCTIONS = [
  "Reads the design systems in this repository and lets a person judge pairs of design candidates.",
  "Before writing an interface: get_manifest, then find_patterns for the requirement, then get_pattern and get_component for what you choose. Name only what the manifest lists; never invent a token, component, variant or value.",
  "Write the interface (schemas/interface.schema.json): names, picks, states, inputs and words only. Record a departure from a SHOULD rule under deviations with its reason; a MUST cannot be departed from. A requirement the system cannot meet goes under unsupported with its reason, never into an improvised value.",
  "validate_interface until ok is true; resolve_interface explains any value.",
  "To have a person choose: propose_pair with two candidates (component files, token changes, palette changes), then await_verdict, and read the reason before proposing again. Each candidate must pass the system's check first; a failing pair is not shown, and its problems come back to you.",
].join(" ");

/* ---------------------------------------------------------------- a system's questions */

const systems = () => readdirSync(join(repo, "systems")).filter((d) => existsSync(join(systemDir(d), "tools", "query.mjs"))).sort();
const run = (system, args, input) =>
  new Promise((resolve) => {
    const child = execFile(process.execPath, [join(systemDir(system), "tools", "query.mjs"), ...args], { encoding: "utf8", maxBuffer: 1 << 28 }, (error, stdout, stderr) => resolve({ code: error ? (error.code ?? 1) : 0, stdout, stderr }));
    if (input !== undefined) child.stdin.end(JSON.stringify(input));
  });

/** Every operation of the first system's query module, as tools. Read once: the operations are code, not data. */
let queryTools = null;
async function systemTools() {
  if (queryTools) return queryTools;
  const [first] = systems();
  if (!first) return (queryTools = []);
  const listed = await run(first, ["--list"]);
  const names = systems();
  queryTools = JSON.parse(listed.stdout).map((op) => ({
    name: op.name,
    description: op.description,
    inputSchema: { ...op.input, properties: { ...op.input.properties, system: { enum: names, description: `The design system, a folder in systems/. Default ${first}.` } } },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    call: async ({ system = first, ...input }) => {
      if (!names.includes(system)) return { error: `${system} is not a system: ${names.join(", ")}` };
      const answer = await run(system, [op.name, "-"], input);
      if (answer.code !== 0) return { error: answer.stderr.trim() || `query exited with ${answer.code}` };
      return { value: JSON.parse(answer.stdout) };
    },
  }));
  return queryTools;
}

/* ---------------------------------------------------------------- the review */

const SESSION = { type: "string", pattern: "^[\\w-]+$", description: "A session id, as propose_pair returns it." };
const CANDIDATE = { $ref: "#/$defs/candidate" };

function reviewTools({ screen }) {
  const lastRound = (h) => h.rounds.at(-1) ?? null;
  return [
    {
      name: "propose_pair",
      description:
        "Shows a person two candidates for one prompt, side by side on the review screen. A candidate is data: whole files (components/<name>.json, palettes.json, or examples/<name>.interface.json for a whole screen) and token value changes ({file, token, $value}); `by` names the model that made it. Each is tried on a copy of the system, on top of what the session keeps, and must pass the system's check: when one fails, nothing is shown and the problems come back. Without a session, starts one. Then call await_verdict.",
      inputSchema: {
        type: "object",
        required: ["prompt", "candidates"],
        additionalProperties: false,
        properties: {
          prompt: { type: "string", description: "What the pair is for, in the person's words." },
          candidates: { type: "object", required: ["a", "b"], additionalProperties: false, properties: { a: CANDIDATE, b: CANDIDATE } },
          show: { type: "array", items: { type: "string" }, description: "Components to draw besides those the candidates change." },
          system: { type: "string", description: "The design system's folder in systems/. Default self." },
          session: { ...SESSION, description: "Add the pair to this session as its next round; the last round must be decided." },
        },
        $defs: { candidate: { type: "object", description: "As tools/design-review/pair.schema.json gives it: { by, note?, files?, tokens? }." } },
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      call: ({ prompt, candidates, show, system = "self", session }) => {
        const pair = { prompt, system, ...(show ? { show } : {}), candidates };
        const problems = pairProblems(pair);
        if (problems.length) return { error: problems.join("; ") };
        let h = null;
        if (session) {
          h = readHistory(session);
          if (h.outcome) return { error: `session ${session} has ended (${h.outcome.result})` };
          if (lastRound(h)?.verdict === null) return { error: `session ${session} has an undecided round: await_verdict first` };
          if (h.system !== system) return { error: `session ${session} is for ${h.system}` };
        }
        const kept = h ? keptState(h) : merge();
        const checks = {};
        for (const side of SIDES) {
          const tried = tryChanges(system, merge(kept, candidates[side]));
          discard(tried.dir);
          checks[side] = { passed: !tried.problems.length, problems: tried.problems, release: tried.release };
        }
        if (SIDES.some((s) => !checks[s].passed)) return { value: { shown: false, checks, note: "Not shown: fix each failing candidate and propose the pair again." } };
        let id = session;
        if (!h) {
          h = newHistory(pair, resolveSystem(systemDir(system)).version);
          mkdirSync(historyDir, { recursive: true });
          id = sessionId(prompt);
        }
        const round = openRound(null, pair);
        round.checks = checks;
        h.rounds.push(round);
        writeHistory(id, h);
        return { value: { shown: true, session: id, round: h.rounds.length, screen: screen(id), checks } };
      },
    },
    {
      name: "await_verdict",
      description: `Waits for the person's verdict on a session's last round, up to \`wait\` seconds (at most ${LONGEST_WAIT}). Returns status pending (call again), decided (verdict a, b, reject, scrap or retry, the reason, the tweaks made to each value and the picked candidate with them), or ended (the session was kept or dropped).`,
      inputSchema: { type: "object", required: ["session"], additionalProperties: false, properties: { session: SESSION, wait: { type: "number", minimum: 0, maximum: LONGEST_WAIT } } },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      call: async ({ session, wait = LONGEST_WAIT }) => {
        const until = Date.now() + Math.min(Math.max(Number(wait) || 0, 0), LONGEST_WAIT) * 1000;
        for (;;) {
          const h = readHistory(session);
          const r = lastRound(h);
          if (r && r.verdict !== null) {
            const picked = r.verdict === "a" || r.verdict === "b" ? tweaked(r, r.verdict) : null;
            return { value: { status: "decided", round: h.rounds.length, verdict: r.verdict, reason: r.reason, tweaks: r.tweaks, ...(picked ? { picked } : {}), outcome: h.outcome } };
          }
          if (h.outcome) return { value: { status: "ended", outcome: h.outcome } };
          if (Date.now() >= until) return { value: { status: "pending", round: h.rounds.length, screen: screen(session) } };
          await new Promise((r) => setTimeout(r, 500));
        }
      },
    },
    {
      name: "get_session",
      description: "A session's whole history (each round's candidates, checks, verdict, reason and tweaks) and what it keeps so far. Without a session, every session with its prompt and outcome. Read past reasons before proposing again.",
      inputSchema: { type: "object", additionalProperties: false, properties: { session: SESSION } },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      call: ({ session }, { listSessions }) => {
        if (!session) return { value: { sessions: listSessions() } };
        const h = readHistory(session);
        return { value: { history: h, kept: keptState(h), screen: screen(session) } };
      },
    },
  ];
}

/* ---------------------------------------------------------------- JSON-RPC */

const reply = (id, result) => ({ jsonrpc: "2.0", id, result });
const failure = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

/**
 * Answers one JSON-RPC message. Returns the message to send back, or null for a notification. `deps` gives what only
 * the server knows: the screen's address for a session, and the session list.
 */
export async function answerMcp(message, deps) {
  if (!message || message.jsonrpc !== "2.0" || typeof message.method !== "string") return failure(message?.id ?? null, -32600, "not a JSON-RPC 2.0 request");
  const { id, method, params = {} } = message;
  const isNotification = !("id" in message);
  if (isNotification) return null;
  const tools = [...(await systemTools()), ...reviewTools(deps)];
  switch (method) {
    case "initialize": {
      const asked = params.protocolVersion;
      return reply(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "design-review", title: "Design review", version: "1.0.0" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, { tools: tools.map(({ call, ...t }) => t) });
    case "tools/call": {
      const tool = tools.find((t) => t.name === params.name);
      if (!tool) return failure(id, -32602, `unknown tool ${params.name}`);
      try {
        const out = await tool.call(params.arguments ?? {}, deps);
        if (out.error) return reply(id, { isError: true, content: [{ type: "text", text: out.error }] });
        return reply(id, { content: [{ type: "text", text: JSON.stringify(out.value) }], structuredContent: out.value });
      } catch (e) {
        return reply(id, { isError: true, content: [{ type: "text", text: e.message }] });
      }
    }
    default:
      return failure(id, -32601, `method ${method} is not offered`);
  }
}

export { PROTOCOL_VERSIONS };
