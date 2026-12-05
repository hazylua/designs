// The palette engine's public surface. Pure: no DOM, no Node APIs, no I/O. It runs the same in Node, a Worker and a
// browser, so the page, the CLI, the HTTP API and the MCP server all call this.
export type * from "./types.ts";
export { generate, resolveConfig, GENERATOR_VERSION, MCU_VERSION, MODES } from "./rules/generate.ts";
export { DEFAULT_CONFIG } from "./rules/defaults.ts";
export { argbFromHex, contrastRatio, CVD_TYPES, distance, hexFromArgb, isCvdType, normalizeHex, simulateCvd } from "./rules/color.ts";
