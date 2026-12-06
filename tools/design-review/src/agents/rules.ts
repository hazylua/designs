import type { AgentCommand, RunContext } from "./types.ts";

/** The agents the app knows without a config file. Claude Code in print mode, with only this app's MCP server and its
 *  tools allowed: it runs on the person's own sign-in, so it counts against their plan like any Claude Code work. */
export const PRESETS: Record<string, AgentCommand> = {
  claude: {
    label: "Claude Code",
    command: "claude",
    args: ["-p", "--mcp-config", "{mcpConfig}", "--strict-mcp-config", "--allowedTools", "mcp__design-review", "--output-format", "text"],
    stdin: true,
  },
};

/** What an agent is asked to do for one request, whatever the agent: the steps go through the MCP tools alone. */
export const instructionsFor = (session: string): string =>
  [
    `You answer one request on a local design-review screen, through its MCP server, "design-review". The session is ${session}.`,
    `1. Call get_session with session ${session}. Read the conversation (messages), the open request, every earlier round with its verdict and reason, and what the session keeps so far.`,
    "2. Follow the server's instructions to read the design system: get_manifest, find_patterns, get_pattern, get_component, get_rules. Name only what the manifest lists.",
    `3. Make two candidates that answer the request in different ways, and call propose_pair with session ${session}; set each candidate's \`by\` to your model's name. When the pair is not shown, fix what its checks report and propose again, at most three times.`,
    `4. When the system cannot meet the request, call say with session ${session}, give_up true and the reason, instead of proposing.`,
    "Stop once a pair is shown or you have said why. Do not wait for the verdict: a new request starts you again.",
  ].join("\n");

const PLACEHOLDER = /\{(instructions|mcpUrl|mcpConfig|session)\}/g;

/** The command's arguments with every placeholder filled. */
export const argsFor = (agent: AgentCommand, context: RunContext): string[] =>
  agent.args.map((a) => a.replace(PLACEHOLDER, (_, key: keyof RunContext) => context[key]));

/**
 * An argument as cmd.exe reads it. On Windows an agent installed through npm is a .cmd file, which only runs through
 * the shell, and the shell joins arguments with spaces: one with spaces or quotes is wrapped in quotes, and quotes
 * and percent signs inside are escaped.
 */
export function quoteForCmd(arg: string): string {
  if (arg !== "" && !/[\s"^&|<>%!]/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '""').replace(/%/g, "%%")}"`;
}

/** The last lines of what a run printed, to say why it stopped. */
export const tailOf = (text: string, lines = 5): string => text.trim().split(/\r?\n/).slice(-lines).join("\n");
