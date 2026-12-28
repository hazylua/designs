export type Mode = "light" | "dark";
export type Level = "error" | "warning";
export type CvdType = "protanopia" | "deuteranopia" | "tritanopia";
export type Vision = "typical" | CvdType;
export type HueBand = [min: number, max: number];

export type PaletteSpec = {
  source?: string;
  hue?: number;
  from?: string;
  hueShift?: number;
  chroma?: number;
  chromaFactor?: number;
  harmonize?: boolean;
  hueBand?: HueBand;
};

export type HarmonizeSettings = { toward: string; amount: number; maxRotation: number; minChroma: number };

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

export type PaletteConfig = {
  palettes: Record<string, PaletteSpec>;
  harmonize: HarmonizeSettings;
  tones: number[];
  roles: Record<string, RoleSpec>;
  checks: Checks;
};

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
  | "hue-without-chroma"
  | "no-source"
  | "harmonize-self"
  | "invalid-role"
  | "unknown-role"
  | "invalid-level"
  | "unknown-cvd"
  | "no-hue-band";

export type ConfigError = { code: ConfigErrorCode; detail: Record<string, unknown> };

export type TraceStep =
  | { step: "source"; hex: string; hue: number; chroma: number; tone: number }
  | { step: "stated"; hue: number; chroma: number }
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
