// The generator's data: what a caller passes in, the config it resolves to, and what it returns.

export type Mode = "light" | "dark";
export type Level = "error" | "warning";
export type CvdType = "protanopia" | "deuteranopia" | "tritanopia";
export type Vision = "typical" | CvdType;
export type HueBand = [min: number, max: number];

/** How a palette is made: from a `source` color, or derived `from` another palette. See rules/defaults.ts. */
export type PaletteSpec = {
  source?: string;
  from?: string;
  hueShift?: number;
  chroma?: number;
  chromaFactor?: number;
  harmonize?: boolean;
  hueBand?: HueBand;
};

export type HarmonizeSettings = { toward: string; amount: number; maxRotation: number; minChroma: number };

/** A palette and a tone, 0 to 100. */
export type ToneRef = [palette: string, tone: number];
export type RoleSpec = Record<Mode, ToneRef>;

export type ContrastCheck = { fg: string; bg: string; min: number; level?: Level };
export type SeparationCheck = { a: string; b: string; min: number; level?: Level };
export type DistinctCheck = { roles?: string[]; min: number; level?: Level; cvd?: CvdType[]; minCvd: number; levelCvd?: Level };
export type SemanticCheck = { roles?: string[]; hueTolerance?: number; minChroma?: number; level?: Level };
export type Checks = {
  contrast?: ContrastCheck[];
  separation?: SeparationCheck[];
  distinct?: DistinctCheck | null;
  semantic?: SemanticCheck | null;
};

/** A complete config: the defaults with a caller's overrides merged in. */
export type PaletteConfig = {
  palettes: Record<string, PaletteSpec>;
  harmonize: HarmonizeSettings;
  tones: number[];
  roles: Record<string, RoleSpec>;
  checks: Checks;
};

/**
 * What a caller passes. Merged over the defaults: palettes and roles one entry at a time (null removes one),
 * harmonize key by key, tones and each kind of check whole.
 */
export type ConfigOverrides = {
  palettes?: Record<string, PaletteSpec | null>;
  harmonize?: Partial<HarmonizeSettings>;
  tones?: number[];
  roles?: Record<string, RoleSpec | null>;
  checks?: Checks;
};

export type ConfigErrorCode =
  | "config-not-object"
  | "invalid-number"
  | "invalid-tones"
  | "invalid-hue-band"
  | "invalid-color"
  | "unknown-palette"
  | "palette-cycle"
  | "source-and-from"
  | "no-source"
  | "harmonize-self"
  | "invalid-role"
  | "unknown-role"
  | "invalid-level"
  | "unknown-cvd"
  | "no-hue-band";

/** A config the engine cannot use. `code` is stable; `detail` names what was wrong. */
export type ConfigError = { code: ConfigErrorCode; detail: Record<string, unknown> };

/** One step from a palette's input to its final hue and chroma. */
export type TraceStep =
  | { step: "source"; hex: string; hue: number; chroma: number; tone: number }
  | { step: "chroma"; chroma: number }
  | { step: "derive"; from: string; hueShift: number; hue: number; chroma: number; capped: boolean }
  | { step: "harmonize"; toward: string; from: number; to: number; rotation: number }
  | { step: "harmonize"; skipped: "target-achromatic"; toward: string; targetChroma: number }
  | { step: "hue-band"; band: HueBand; from: number; to: number };

export type GeneratedPalette = {
  hue: number;
  chroma: number;
  keyColor: string;
  hueBand: HueBand | null;
  trace: TraceStep[];
  /** `#rrggbb` by tone, the tone as a string key. */
  tones: Record<string, string>;
};

export type RoleColor = { palette: string; tone: number; hex: string; lstar: number };

type CheckBase = { mode: Mode; level: Level; ok: boolean; roles: string[] };
export type CheckResult =
  | (CheckBase & { check: "contrast" | "separation"; measured: number; required: number })
  | (CheckBase & { check: "distinct"; vision: Vision; measured: number; required: number })
  | (CheckBase & {
      check: "semantic";
      measured: { hue: number; chroma: number };
      required: { band: HueBand; tolerance: number; minChroma: number };
    });

export type Validation = { passed: boolean; counts: { error: number; warning: number }; results: CheckResult[] };

export type PaletteResult = {
  generator: { name: string; version: string; materialColorUtilities: string };
  input: PaletteConfig;
  palettes: Record<string, GeneratedPalette>;
  roles: Record<Mode, Record<string, RoleColor>>;
  validation: Validation;
};
