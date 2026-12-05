// The page's state as plain data, and the named changes to it. The form holds text as typed (so a half-typed number
// stays on screen); configFromDraft turns it into the config the engine reads, on every render.
import { DEFAULT_CONFIG, resolveConfig, type Checks, type ConfigOverrides, type PaletteConfig, type PaletteSpec, type RoleSpec } from "../palettes/index.ts";

export type PaletteDraft = {
  kind: "source" | "from";
  source: string;
  from: string;
  hueShift: string;
  chroma: string;
  chromaFactor: string;
  harmonize: boolean;
  bandMin: string;
  bandMax: string;
};

type Advanced = { roles: Record<string, RoleSpec>; checks: Checks };

export type EditorState = {
  palettes: Record<string, PaletteDraft>;
  harmonize: { toward: string; amount: string; maxRotation: string; minChroma: string };
  tones: string;
  /** The roles and checks as JSON text, and the last text that parsed. */
  advancedText: string;
  advanced: Advanced;
  advancedError: string | null;
};

export type EditorAction =
  | { type: "setPalette"; name: string; field: keyof PaletteDraft; value: string | boolean }
  | { type: "setHarmonize"; field: keyof EditorState["harmonize"]; value: string }
  | { type: "setTones"; value: string }
  | { type: "setAdvanced"; value: string }
  | { type: "reset" };

const text = (n: number | undefined): string => (n == null ? "" : String(n));
const clone = <T>(v: T): T => structuredClone(v);
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function draftPalette(spec: PaletteSpec, names: string[], name: string): PaletteDraft {
  return {
    kind: spec.from != null ? "from" : "source",
    source: spec.source ?? "#808080",
    from: spec.from ?? names.find((n) => n !== name) ?? "",
    hueShift: text(spec.hueShift ?? 0),
    chroma: text(spec.chroma),
    chromaFactor: text(spec.chromaFactor),
    harmonize: spec.harmonize === true,
    bandMin: text(spec.hueBand?.[0]),
    bandMax: text(spec.hueBand?.[1]),
  };
}

/** The form's state for a complete config. */
export function stateFromConfig(config: PaletteConfig): EditorState {
  const names = Object.keys(config.palettes);
  const advanced = clone({ roles: config.roles, checks: config.checks });
  return {
    palettes: Object.fromEntries(names.map((n) => [n, draftPalette(config.palettes[n] ?? {}, names, n)])),
    harmonize: {
      toward: config.harmonize.toward,
      amount: text(config.harmonize.amount),
      maxRotation: text(config.harmonize.maxRotation),
      minChroma: text(config.harmonize.minChroma),
    },
    tones: config.tones.join(", "),
    advancedText: JSON.stringify(advanced, null, 2),
    advanced,
    advancedError: null,
  };
}

// An empty field is "not set". A field the engine needs but the user emptied becomes NaN, which the engine reports as
// invalid-number naming the field, instead of the page guessing a value.
const optionalNumber = (s: string): number | undefined => (s.trim() === "" ? undefined : Number(s));

function paletteFromDraft(d: PaletteDraft): PaletteSpec {
  // Built in the defaults' key order, so an unchanged palette compares equal and stays out of the address.
  const out: PaletteSpec = {};
  if (d.kind === "source") out.source = d.source.trim();
  else {
    out.from = d.from;
    out.hueShift = optionalNumber(d.hueShift) ?? 0;
  }
  const chroma = optionalNumber(d.chroma);
  if (chroma !== undefined) out.chroma = chroma;
  const factor = optionalNumber(d.chromaFactor);
  if (d.kind === "from" && factor !== undefined) out.chromaFactor = factor;
  if (d.harmonize) out.harmonize = true;
  const lo = optionalNumber(d.bandMin);
  const hi = optionalNumber(d.bandMax);
  if (lo !== undefined || hi !== undefined) out.hueBand = [lo ?? Number.NaN, hi ?? Number.NaN];
  return out;
}

/** The complete config the form describes. */
export function configFromState(state: EditorState): PaletteConfig {
  return {
    palettes: Object.fromEntries(Object.entries(state.palettes).map(([n, d]) => [n, paletteFromDraft(d)])),
    harmonize: {
      toward: state.harmonize.toward,
      amount: Number(state.harmonize.amount),
      maxRotation: Number(state.harmonize.maxRotation),
      minChroma: Number(state.harmonize.minChroma),
    },
    tones: state.tones
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number),
    roles: state.advanced.roles,
    checks: state.advanced.checks,
  };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "setPalette": {
      const current = state.palettes[action.name];
      if (!current) return state;
      return { ...state, palettes: { ...state.palettes, [action.name]: { ...current, [action.field]: action.value } } };
    }
    case "setHarmonize":
      return { ...state, harmonize: { ...state.harmonize, [action.field]: action.value } };
    case "setTones":
      return { ...state, tones: action.value };
    case "setAdvanced":
      try {
        const parsed = JSON.parse(action.value) as Partial<Advanced>;
        return { ...state, advancedText: action.value, advanced: { roles: parsed.roles ?? {}, checks: parsed.checks ?? {} }, advancedError: null };
      } catch (e) {
        return { ...state, advancedText: action.value, advancedError: (e as Error).message };
      }
    case "reset":
      return stateFromConfig(DEFAULT_CONFIG);
  }
}

/** What differs from the defaults, in the shape the engine and the API take. The page's address carries this. */
export function overridesFromConfig(config: PaletteConfig): ConfigOverrides {
  const out: ConfigOverrides = {};
  const changedEntries = <T>(mine: Record<string, T>, defaults: Record<string, T>): Record<string, T | null> | undefined => {
    const changed: Record<string, T | null> = {};
    for (const [k, v] of Object.entries(mine)) if (!same(v, defaults[k])) changed[k] = v;
    for (const k of Object.keys(defaults)) if (!(k in mine)) changed[k] = null;
    return Object.keys(changed).length ? changed : undefined;
  };
  const palettes = changedEntries(config.palettes, DEFAULT_CONFIG.palettes);
  if (palettes) out.palettes = palettes;
  const roles = changedEntries(config.roles, DEFAULT_CONFIG.roles);
  if (roles) out.roles = roles;
  const checks = Object.fromEntries(Object.entries(config.checks).filter(([k, v]) => !same(v, DEFAULT_CONFIG.checks[k as keyof Checks])));
  if (Object.keys(checks).length) out.checks = checks;
  const harmonize = Object.fromEntries(
    Object.entries(config.harmonize).filter(([k, v]) => !same(v, DEFAULT_CONFIG.harmonize[k as keyof PaletteConfig["harmonize"]])),
  );
  if (Object.keys(harmonize).length) out.harmonize = harmonize;
  if (!same(config.tones, DEFAULT_CONFIG.tones)) out.tones = config.tones;
  return out;
}

/** The URL fragment for a config: empty for the defaults. */
export function hashFromConfig(config: PaletteConfig): string {
  const overrides = overridesFromConfig(config);
  return Object.keys(overrides).length ? `#${encodeURIComponent(JSON.stringify(overrides))}` : "";
}

/** The config a URL fragment carries, merged over the defaults. A broken fragment gives the defaults, not a broken page. */
export function configFromHash(hash: string): PaletteConfig {
  try {
    const overrides: unknown = hash.length > 1 ? JSON.parse(decodeURIComponent(hash.slice(1))) : {};
    return clone(resolveConfig(overrides as ConfigOverrides));
  } catch {
    return clone(DEFAULT_CONFIG);
  }
}
