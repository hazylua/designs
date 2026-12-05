// Writes generated palettes into a design system's color tokens. Pure: no I/O; the CLI and the drift test read and
// write the files.
export type * from "./types.ts";
export { PRIMITIVE_PREFIX, primitiveName, standaloneConfig, tokenFiles } from "./rules/tokens.ts";
