// The screen's actions: each parses its input, calls one flow and maps a refusal to an ActionError whose message is
// the refusal's words.
import { ActionError, defineAction } from "astro:actions";
import { z } from "zod";
import { PLAN_FILE, SIDES } from "../candidates/index.ts";
import { describeError, describeGalleryError } from "../app/errors.ts";
import { startAgentFor } from "../app/agents.ts";
import { addReference, chatReferences, drawView, galleryOf, removeReference, resetReferences, VIEW_KINDS, type GalleryError } from "../gallery/index.ts";
import { AGENT_NAME, isRunning, labelOf, listAgents } from "../agents/index.ts";
import {
  agentsSeen,
  decideRound,
  drawCandidate,
  dropSession,
  finishSession,
  homeState,
  reopenSession,
  SESSION_ID,
  sessionView,
  startFromPlan,
  startFromPrompt,
  VERDICTS,
  type History,
  type SessionError,
} from "../sessions/index.ts";
import type { Result } from "../shared/result.ts";

const sessionId = z.string().regex(SESSION_ID);
const roundIndex = z.number().int().min(0);

const NOT_FOUND = new Set<SessionError["code"]>(["not-a-session"]);
const CONFLICT = new Set<SessionError["code"]>(["ended", "not-ended", "not-ready", "has-rounds", "not-the-round", "uncommitted", "has-commits"]);

/** A flow's value, or its refusal as an ActionError. */
function valueOf<T>(result: Result<T, SessionError>): T {
  if (result.ok) return result.value;
  const code = NOT_FOUND.has(result.error.code) ? "NOT_FOUND" : CONFLICT.has(result.error.code) ? "CONFLICT" : "BAD_REQUEST";
  throw new ActionError({ code, message: describeError(result.error) });
}

/** A gallery flow's value, or its refusal as an ActionError. */
function galleryValue<T>(result: Result<T, GalleryError>): T {
  if (result.ok) return result.value;
  throw new ActionError({
    code: result.error.code === "not-a-view" ? "NOT_FOUND" : "BAD_REQUEST",
    message: describeGalleryError(result.error),
  });
}

const viewRef = z.object({
  system: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(VIEW_KINDS),
  name: z.string().regex(/^[a-z0-9-]+$/),
});

const mcpUrlOf = (url: URL): string => new URL("/mcp", url).href;

/** Who answers a session, as the screen shows it: its configured agent, if any, and whether it is running. */
const agentStateOf = (id: string, h: Pick<History, "agent">) => ({
  name: h.agent,
  label: h.agent ? labelOf(h.agent) : null,
  isRunning: isRunning(id),
});

export const server = {
  gallery: defineAction({
    input: z.object({ system: viewRef.shape.system }),
    handler: ({ system }) => galleryValue(galleryOf(system)),
  }),
  view: defineAction({
    input: viewRef.extend({ sample: z.boolean().default(false) }),
    handler: async ({ sample, ...ref }) => galleryValue(await drawView(ref, sample)),
  }),
  references: defineAction({ handler: () => chatReferences() }),
  addReference: defineAction({
    input: viewRef,
    handler: (ref) => galleryValue(addReference(ref)),
  }),
  removeReference: defineAction({
    input: viewRef,
    handler: (ref) => removeReference(ref),
  }),
  resetReferences: defineAction({ handler: () => resetReferences() }),
  home: defineAction({
    handler: () => {
      const agents = listAgents();
      const state = homeState();
      const agentStates = Object.fromEntries(
        state.chat.filter((c) => c.session.state === "generating").map((c) => [c.session.id, agentStateOf(c.session.id, { agent: c.agent })]),
      );
      return {
        ...state,
        agentStates,
        seen: agentsSeen(),
        agents: agents.ok ? agents.value : [],
        agentsProblem: agents.ok ? null : agents.error,
      };
    },
  }),
  session: defineAction({
    input: z.object({ id: sessionId }),
    handler: ({ id }) => {
      const view = valueOf(sessionView(id));
      return {
        ...view,
        agent: agentStateOf(id, view.history),
        seen: agentsSeen(),
      };
    },
  }),
  startFromPrompt: defineAction({
    input: z.object({
      system: z.string().regex(/^[a-z0-9-]+$/),
      prompt: z.string().max(10_000),
      agent: z.string().regex(AGENT_NAME).nullable(),
    }),
    handler: async ({ system, prompt, agent }, context) => {
      const started = valueOf(await startFromPrompt(system, prompt, agent));
      await startAgentFor(started.id, mcpUrlOf(context.url));
      return started;
    },
  }),
  startFromPlan: defineAction({
    input: z.object({ plan: z.string().regex(PLAN_FILE) }),
    handler: async ({ plan }) => valueOf(await startFromPlan(plan)),
  }),
  runAgain: defineAction({
    input: z.object({ id: sessionId }),
    handler: async ({ id }, context) => (await startAgentFor(id, mcpUrlOf(context.url)), true),
  }),
  draw: defineAction({
    input: z.object({
      id: sessionId,
      round: roundIndex,
      side: z.enum(SIDES),
      tweak: z
        .object({
          path: z.string(),
          to: z.union([z.string(), z.number(), z.boolean(), z.null()]),
        })
        .optional(),
    }),
    handler: async ({ id, round, side, tweak }) => valueOf(await drawCandidate(id, round, side, tweak)),
  }),
  decide: defineAction({
    input: z.object({
      id: sessionId,
      round: roundIndex,
      verdict: z.enum(VERDICTS),
      reason: z.string().max(10_000).optional(),
    }),
    handler: async ({ id, round, verdict, reason }) => valueOf(await decideRound(id, round, verdict, reason)),
  }),
  finish: defineAction({
    input: z.object({
      id: sessionId,
      release: z.object({ version: z.string().max(40), entry: z.string().max(50_000) }).optional(),
    }),
    handler: async ({ id, release }, context) => {
      const done = valueOf(await finishSession(id, release));
      if (done.followUp) await startAgentFor(done.followUp, mcpUrlOf(context.url));
      return done;
    },
  }),
  reopen: defineAction({
    input: z.object({ id: sessionId }),
    handler: async ({ id }, context) => {
      const started = valueOf(await reopenSession(id));
      await startAgentFor(started.id, mcpUrlOf(context.url));
      return started;
    },
  }),
  drop: defineAction({
    input: z.object({ id: sessionId }),
    handler: async ({ id }) => valueOf(await dropSession(id)),
  }),
};
