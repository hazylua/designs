// Starting a session's configured agent when its request waits for one: after the person asks for a session, a
// finished session asks for the follow-up of its retried rounds, or the person presses Run again. Only that session's request: a request an agent
// gave back waits for the person, so a failing agent is never started over and over.
import { isRunning, labelOf, runAgent } from "../agents/index.ts";
import { giveBackRequest, takeRequest, waitingForAgents } from "../sessions/index.ts";

export async function startAgentFor(session: string, mcpUrl: string): Promise<void> {
  const waiting = waitingForAgents().find((w) => w.session === session);
  if (!waiting || isRunning(session)) return;
  const label = labelOf(waiting.agent);
  if (!(await takeRequest(session, label))) return;
  const started = runAgent(waiting.agent, session, mcpUrl, (failure) => {
    // A run that ended without a pair or a word gives the request back too; one that answered it has none to give.
    void giveBackRequest(session, label, failure ?? `${label} finished without proposing the session.`);
  });
  if (!started.ok) await giveBackRequest(session, label, started.error);
}
