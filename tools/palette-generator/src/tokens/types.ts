export type TokenFile = Record<string, unknown>;

export type TokenFiles = { base: TokenFile; light: TokenFile; dark: TokenFile };

export type TokenErrorCode = "incomplete-config" | "unknown-token" | "base-token-varies-by-mode";

export type TokenError = { code: TokenErrorCode; detail: Record<string, unknown> };
