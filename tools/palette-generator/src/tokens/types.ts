/** A design-token file, parsed: W3C Design Tokens format, every token at the top level. */
export type TokenFile = Record<string, unknown>;

/** A system's color token files: the mode-independent `tokens.json` and one file per mode. */
export type TokenFiles = { base: TokenFile; light: TokenFile; dark: TokenFile };

export type TokenErrorCode = "incomplete-config" | "unknown-token" | "base-token-varies-by-mode";

/** A palette config or token set the writer cannot use. `code` is stable; `detail` names what was wrong. */
export type TokenError = { code: TokenErrorCode; detail: Record<string, unknown> };
