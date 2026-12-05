// Config in, palettes out. Deterministic: the same config and the same vendored Material Color Utilities give the
// same hex values on every run. Every palette carries a trace of the steps that produced its hue and chroma, and a
// bad config is an error with a code, never a guess.
import { Hct } from "../../../vendor/material-color-utilities/hct/hct.js";
import { TonalPalette } from "../../../vendor/material-color-utilities/palettes/tonal_palette.js";
import { lstarFromArgb } from "../../../vendor/material-color-utilities/utils/color_utils.js";
import { isRecord, round } from "../../shared/numbers.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { ConfigError, ConfigOverrides, GeneratedPalette, HueBand, Mode, PaletteConfig, PaletteResult, RoleColor, TraceStep } from "../types.ts";
import { argbFromHex, hexFromArgb, hueDifference, hueInBand, normalizeHex } from "./color.ts";
import { DEFAULT_CONFIG } from "./defaults.ts";
import { checkNumber, ConfigProblem } from "./problem.ts";
import { validate } from "./validate.ts";

export const GENERATOR_VERSION = "0.1.0";
export const MCU_VERSION = "0.4.0";
export const MODES: readonly Mode[] = ["light", "dark"];

const sanitizeHue = (h: number): number => ((h % 360) + 360) % 360;

function mergeEntries<T>(base: Record<string, T>, over: Record<string, T | null> | undefined): Record<string, T> {
  const out = { ...base };
  for (const [k, v] of Object.entries(over ?? {})) {
    if (v === null) delete out[k];
    else out[k] = v;
  }
  return out;
}

/**
 * Merges a caller's overrides over the defaults. Palettes and roles are replaced one entry at a time (null removes
 * one); harmonize is merged key by key; tones and each kind of check are replaced whole.
 */
export function resolveConfig(overrides: ConfigOverrides = {}): PaletteConfig {
  return {
    palettes: mergeEntries(DEFAULT_CONFIG.palettes, overrides.palettes),
    harmonize: { ...DEFAULT_CONFIG.harmonize, ...overrides.harmonize },
    tones: overrides.tones ?? DEFAULT_CONFIG.tones,
    roles: mergeEntries(DEFAULT_CONFIG.roles, overrides.roles),
    checks: { ...DEFAULT_CONFIG.checks, ...overrides.checks },
  };
}

function checkTones(tones: unknown): number[] {
  if (!Array.isArray(tones) || tones.length === 0) throw new ConfigProblem("invalid-tones", { tones });
  const list = tones.map((t, i) => checkNumber(t, `tones[${i}]`, { min: 0, max: 100 }));
  return [...new Set(list)].toSorted((a, b) => a - b);
}

function checkBand(band: unknown, where: string): HueBand {
  if (!Array.isArray(band) || band.length !== 2) throw new ConfigProblem("invalid-hue-band", { where, band });
  return [checkNumber(band[0], `${where}[0]`, { min: 0, max: 360 }), checkNumber(band[1], `${where}[1]`, { min: 0, max: 360 })];
}

type ResolvedPalette = { hue: number; chroma: number; hueBand: HueBand | null; trace: TraceStep[] };

/** Resolves every palette's hue and chroma, following `from` references and applying harmonization and hue bands. */
function resolvePalettes({ palettes, harmonize }: PaletteConfig): Map<string, ResolvedPalette> {
  const done = new Map<string, ResolvedPalette>();
  const visiting = new Set<string>();

  const resolve = (name: string, chain: string[]): ResolvedPalette => {
    const known = done.get(name);
    if (known) return known;
    const entry = palettes[name];
    if (!isRecord(entry)) throw new ConfigProblem("unknown-palette", { name, referencedBy: chain.at(-1) ?? null });
    if (visiting.has(name)) throw new ConfigProblem("palette-cycle", { chain: [...chain, name] });
    visiting.add(name);

    const trace: TraceStep[] = [];
    let hue: number;
    let chroma: number;
    if (entry.source != null && entry.from != null) throw new ConfigProblem("source-and-from", { palette: name });
    if (entry.source != null) {
      const hex = normalizeHex(entry.source);
      if (!hex) throw new ConfigProblem("invalid-color", { palette: name, value: entry.source });
      const hct = Hct.fromInt(argbFromHex(hex));
      hue = hct.hue;
      chroma = entry.chroma != null ? checkNumber(entry.chroma, `palettes.${name}.chroma`, { min: 0, max: 200 }) : hct.chroma;
      trace.push({ step: "source", hex, hue: round(hct.hue), chroma: round(hct.chroma), tone: round(hct.tone) });
      if (entry.chroma != null) trace.push({ step: "chroma", chroma: round(chroma) });
    } else if (entry.from != null) {
      const base = resolve(entry.from, [...chain, name]);
      const shift = checkNumber(entry.hueShift ?? 0, `palettes.${name}.hueShift`, { min: -360, max: 360 });
      hue = sanitizeHue(base.hue + shift);
      chroma = entry.chroma != null ? checkNumber(entry.chroma, `palettes.${name}.chroma`, { min: 0, max: 200 }) : base.chroma;
      let capped = false;
      if (entry.chromaFactor != null) {
        const cap = base.chroma * checkNumber(entry.chromaFactor, `palettes.${name}.chromaFactor`, { min: 0 });
        capped = chroma > cap;
        if (capped) chroma = cap;
      }
      trace.push({ step: "derive", from: entry.from, hueShift: shift, hue: round(hue), chroma: round(chroma), capped });
    } else {
      throw new ConfigProblem("no-source", { palette: name });
    }

    if (entry.harmonize) {
      if (harmonize.toward === name) throw new ConfigProblem("harmonize-self", { palette: name });
      const target = resolve(harmonize.toward, [...chain, name]);
      const minChroma = checkNumber(harmonize.minChroma, "harmonize.minChroma", { min: 0 });
      if (target.chroma < minChroma) {
        trace.push({ step: "harmonize", skipped: "target-achromatic", toward: harmonize.toward, targetChroma: round(target.chroma) });
      } else {
        const amount = checkNumber(harmonize.amount, "harmonize.amount", { min: 0, max: 1 });
        const max = checkNumber(harmonize.maxRotation, "harmonize.maxRotation", { min: 0, max: 180 });
        const rotation = Math.min(hueDifference(hue, target.hue) * amount, max);
        // Material's rotationDirection: the shorter way round.
        const direction = sanitizeHue(target.hue - hue) <= 180 ? 1 : -1;
        const before = hue;
        hue = sanitizeHue(hue + direction * rotation);
        trace.push({ step: "harmonize", toward: harmonize.toward, from: round(before), to: round(hue), rotation: round(direction * rotation) });
      }
    }

    if (entry.hueBand != null) {
      const band = checkBand(entry.hueBand, `palettes.${name}.hueBand`);
      if (!hueInBand(hue, band)) {
        const edge = hueDifference(hue, band[0]) <= hueDifference(hue, band[1]) ? band[0] : band[1];
        trace.push({ step: "hue-band", band, from: round(hue), to: edge });
        hue = edge;
      }
    }

    visiting.delete(name);
    const out = { hue, chroma, hueBand: entry.hueBand ?? null, trace };
    done.set(name, out);
    return out;
  };

  for (const name of Object.keys(palettes)) resolve(name, []);
  return done;
}

function build(overrides: ConfigOverrides): PaletteResult {
  if (!isRecord(overrides)) throw new ConfigProblem("config-not-object");
  const input = resolveConfig(overrides);
  const tones = checkTones(input.tones);
  const resolved = resolvePalettes(input);

  const palettes: Record<string, GeneratedPalette> = {};
  const tonal = new Map<string, TonalPalette>();
  for (const name of Object.keys(input.palettes)) {
    const r = resolved.get(name);
    if (!r) continue; // resolvePalettes resolves every key, so this never happens
    const p = TonalPalette.fromHueAndChroma(r.hue, r.chroma);
    tonal.set(name, p);
    palettes[name] = {
      hue: round(r.hue),
      chroma: round(r.chroma),
      keyColor: hexFromArgb(p.keyColor.toInt()),
      hueBand: r.hueBand,
      trace: r.trace,
      tones: Object.fromEntries(tones.map((t) => [String(t), hexFromArgb(p.tone(t))])),
    };
  }

  const roles: Record<Mode, Record<string, RoleColor>> = { light: {}, dark: {} };
  for (const mode of MODES) {
    for (const [role, def] of Object.entries(input.roles)) {
      const ref: unknown = isRecord(def) ? def[mode] : undefined;
      if (!Array.isArray(ref) || ref.length !== 2) throw new ConfigProblem("invalid-role", { role, mode, value: ref ?? null });
      const [palette, tone] = ref as [string, unknown];
      const p = tonal.get(palette);
      if (!p) throw new ConfigProblem("unknown-palette", { name: palette, referencedBy: `roles.${role}.${mode}` });
      const t = checkNumber(tone, `roles.${role}.${mode}`, { min: 0, max: 100 });
      const argb = p.tone(t);
      roles[mode][role] = { palette, tone: t, hex: hexFromArgb(argb), lstar: round(lstarFromArgb(argb)) };
    }
  }

  return {
    generator: { name: "palette-generator", version: GENERATOR_VERSION, materialColorUtilities: MCU_VERSION },
    input: { ...input, tones },
    palettes,
    roles,
    validation: validate({ palettes, roles, checks: input.checks }),
  };
}

/**
 * Generates tonal palettes and role colors from a caller's overrides (merged over DEFAULT_CONFIG), then validates
 * them. A config the engine can't use is an error with a stable code; failed checks are not errors, they are in
 * `validation`.
 */
export function generate(overrides: ConfigOverrides = {}): Result<PaletteResult, ConfigError> {
  try {
    return ok(build(overrides));
  } catch (e) {
    if (e instanceof ConfigProblem) return err(e.error);
    throw e;
  }
}
