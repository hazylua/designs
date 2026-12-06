// The screen's actions: each parses its input, calls one flow and maps a refusal to an ActionError whose message is
// the refusal's words.
import { ActionError, defineAction } from "astro:actions";
import { z } from "zod";
import { SIDES } from "../candidates/index.ts";
import { describeError } from "../app/errors.ts";
import { startAgentFor } from "../app/agents.ts";
import { AGENT_NAME, isRunning, labelOf, listAgents } from "../agents/index.ts";
import {
  addRound,
  agentsSeen,
  askInSession,
  startFromPrompt,
  commitSession,
  decideRound,
  drawCandidate,
  dropSession,
  homeState,
  keepSession,
  SESSION_ID,
  sessionStatus,
  sessionView,
  startSession,
  VERDICTS,
  type SessionError,
} from "../sessions/index.ts";
import type { Result } from "../shared/result.ts";

const sessionId = z.string().regex(SESSION_ID);
const pairName = z.string().regex(/^[\w-]+\.json$/);

const NOT_FOUND = new Set<SessionError["code"]>(["not-a-session"]);
const CONFLICT = new Set<SessionError["code"]>(["ended", "undecided-round", "no-open-round", "version-moved", "uncommitted", "nothing-to-commit"]);

/** A flow's value, or its refusal as an ActionError. */
function valueOf<T>(result: Result<T, SessionError>): T {
  if (result.ok) return result.value;
  const code = NOT_FOUND.has(result.error.code) ? "NOT_FOUND" : CONFLICT.has(result.error.code) ? "CONFLICT" : "BAD_REQUEST";
  throw new ActionError({ code, message: describeError(result.error) });
}

const mcpUrlOf = (url: URL): string => new URL("/mcp", url).href;

export const server = {
  home: defineAction({
    handler: () => {
      const agents = listAgents();
      return { ...homeState(), agents: agents.ok ? agents.value : [], agentsProblem: agents.ok ? null : agents.error };
    },
  }),
  session: defineAction({
    input: z.object({ id: sessionId }),
    handler: ({ id }) => {
      const view = valueOf(sessionView(id));
      const agent = view.history.agent ?? null;
      return { ...view, agent: { name: agent, label: agent ? labelOf(agent) : null, isRunning: isRunning(id), seen: agentsSeen() } };
    },
  }),
  startFromPrompt: defineAction({
    input: z.object({ system: z.string().regex(/^[a-z0-9-]+$/), prompt: z.string().max(10_000), agent: z.string().regex(AGENT_NAME).nullable() }),
    handler: async ({ system, prompt, agent }, context) => {
      const started = valueOf(await startFromPrompt(system, prompt, agent));
      await startAgentFor(started.id, mcpUrlOf(context.url));
      return started;
    },
  }),
  ask: defineAction({
    input: z.object({ id: sessionId, text: z.string().max(10_000) }),
    handler: async ({ id, text }, context) => {
      valueOf(await askInSession(id, text));
      await startAgentFor(id, mcpUrlOf(context.url));
      return true;
    },
  }),
  runAgain: defineAction({ input: z.object({ id: sessionId }), handler: async ({ id }, context) => (await startAgentFor(id, mcpUrlOf(context.url)), true) }),
  start: defineAction({ input: z.object({ pair: pairName }), handler: async ({ pair }) => valueOf(await startSession(pair)) }),
  addRound: defineAction({ input: z.object({ id: sessionId, pair: pairName }), handler: async ({ id, pair }) => valueOf(await addRound(id, pair)) }),
  draw: defineAction({
    input: z.object({
      id: sessionId,
      side: z.enum(SIDES),
      tweak: z.object({ path: z.string(), to: z.union([z.string(), z.number(), z.boolean(), z.null()]) }).optional(),
    }),
    handler: async ({ id, side, tweak }) => valueOf(await drawCandidate(id, side, tweak)),
  }),
  decide: defineAction({
    input: z.object({ id: sessionId, verdict: z.enum(VERDICTS), reason: z.string().max(10_000).optional() }),
    handler: async ({ id, verdict, reason }, context) => {
      const decided = valueOf(await decideRound(id, verdict, reason));
      await startAgentFor(id, mcpUrlOf(context.url));
      return decided;
    },
  }),
  keep: defineAction({ input: z.object({ id: sessionId }), handler: async ({ id }) => valueOf(await keepSession(id)) }),
  drop: defineAction({ input: z.object({ id: sessionId }), handler: async ({ id }) => valueOf(await dropSession(id)) }),
  status: defineAction({ input: z.object({ id: sessionId }), handler: ({ id }) => valueOf(sessionStatus(id)) }),
  commit: defineAction({
    input: z.object({ id: sessionId, files: z.array(z.string()), message: z.string().max(10_000) }),
    handler: async ({ id, files, message }) => valueOf(await commitSession(id, files, message)),
  }),
};
