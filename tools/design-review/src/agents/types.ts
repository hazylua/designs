// An agent the app can start to answer a session's requests: any program that takes instructions, connects to an MCP
// server over HTTP and calls its tools. It is a command with arguments, so the app knows nothing of one agent's API.
import { z } from "zod";

export const AGENT_NAME = /^[a-z0-9-]+$/;

/**
 * A command line. In `args`, {instructions} is what the agent is asked to do, {mcpUrl} the app's MCP endpoint,
 * {mcpConfig} the path of a JSON file naming that endpoint as the server "design-review" (the mcpServers format many
 * agents read) and {session} the session's id. With `stdin`, the instructions are written to the program's input
 * instead.
 */
export const agentCommandSchema = z.strictObject({
  label: z.string().min(1),
  command: z.string().min(1),
  args: z.array(z.string()).default([]),
  stdin: z.boolean().default(false),
});

export const agentsFileSchema = z.strictObject({
  $schema: z.string().optional(),
  agents: z.record(z.string().regex(AGENT_NAME, "an agent's name is lowercase letters, digits and dashes"), agentCommandSchema),
});

export type AgentCommand = z.infer<typeof agentCommandSchema>;
export type AgentsFile = z.infer<typeof agentsFileSchema>;

/** An agent as the screen lists it. */
export type AgentListing = { name: string; label: string; command: string };

/** What a run is given: the values its command's placeholders take. */
export type RunContext = { session: string; mcpUrl: string; mcpConfig: string; instructions: string };
