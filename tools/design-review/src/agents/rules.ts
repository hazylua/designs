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
    `1. Call get_session with session ${session}. Its prompt is the theme the person asked for. When it follows an earlier session, get_session gives that session too, and the request says why: it lists that session's retried rounds with the person's reasons (read the candidates that were turned down), or it reopens the theme and lists what that session already committed (build on it, don't repeat it). When the person picked views in the gallery as references, the request lists them with their files (systems/<system>/components/<name>.json for a component, examples/<name>.interface.json for a screen): the request is about those, so read them first with get_component or the interface file, and change what the request asks of them.`,
    "2. Follow the server's instructions to read the design system: get_manifest, find_patterns, get_pattern, get_component, get_rules. Name only what the manifest lists.",
    "3. Plan the session: a short title and one round per thing to decide for the theme, usually 3 to 8, each changing its own values. For a follow-up, one round per retried round, with changes different from the ones turned down, that answer the reason.",
    `4. For each round make two candidates that answer it in different ways, and call propose_session with session ${session}, the title and every round; set each candidate's \`by\` to your model's name. When it is not shown, fix what the checks report and propose again, at most three times.`,
    `5. When the system cannot meet the request, call say with session ${session}, give_up true and the reason, instead of proposing.`,
    "Stop once the session is shown or you have said why. Do not wait for the person's verdicts.",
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
