// llms.txt: a plain-text guide for language models, built from the operations table.
import { OPERATIONS } from "./operations.ts";

/** The guide for the tool served at `basePath` (ending in "/"). Links are relative to the guide itself. */
export function buildLlmsTxt(basePath: string): string {
  const example = JSON.stringify({ palettes: { primary: { source: "#2a78d6" } } });
  return `# Palette generator

> Deterministic tonal palettes in HCT for the Self design system, from a few source colors, checked for contrast, separation, distinguishability (with simulated color vision deficiencies) and status-hue meaning in light and dark mode. Same input, same colors.

Every operation takes GET with query parameters or POST with a JSON body, and returns JSON. Errors are {"error":{"code","detail"}} with status 400 (malformed request) or 422 (a config the generator can't use). Paths below are relative to ${basePath}.

- [OpenAPI description](openapi.json): every operation with its request and response schema
- MCP server: ${basePath}mcp (Streamable HTTP, stateless, no authentication). Its tools are the operations below.

## Operations

${OPERATIONS.map((op) => `- ${op.name}: GET or POST api/${op.path}. ${op.description}`).join("\n")}

## Example

POST api/generate with ${example}

or GET api/generate?config=${encodeURIComponent(example)}

The answer has palettes (tones by name), roles (light and dark colors by role), and validation (passed, counts, and every check with measured and required values). Read validation.results where ok is false to see what to change.
`;
}
