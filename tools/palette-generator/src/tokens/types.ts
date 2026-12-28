import type { ConfigOverrides, PaletteResult } from "../palettes/index.ts";

export type TokenFile = Record<string, unknown>;

export type ModeFiles = { light: TokenFile; dark: TokenFile };

export type TokenFiles = ModeFiles & { themes: Record<string, TokenFile> };

export type ThemeConfig = { id: string; name: string; config: ConfigOverrides };

export type ThemeResult = { id: string; name: string; result: PaletteResult };

export type TokenErrorCode = "incomplete-config" | "no-themes" | "roles-differ" | "unknown-token";

export type TokenError = { code: TokenErrorCode; detail: Record<string, unknown> };
