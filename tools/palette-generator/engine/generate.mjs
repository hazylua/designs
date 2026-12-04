// Config in, palettes out. Deterministic: the same config and the same vendored Material Color Utilities give the
// same hex values on every run. Every palette carries a trace of the steps that produced its hue and chroma, and a
// bad config is an error with a code, never a guess.
import { Hct } from "../vendor/material-color-utilities/hct/hct.js";
import { TonalPalette } from "../vendor/material-color-utilities/palettes/tonal_palette.js";
import { lstarFromArgb } from "../vendor/material-color-utilities/utils/color_utils.js";
import { argbFromHex, hexFromArgb, hueDifference, hueInBand, normalizeHex } from "./color.mjs";
import { DEFAULT_CONFIG } from "./defaults.mjs";
import { MODES, PaletteConfigError } from "./errors.mjs";
import { validate } from "./validate.mjs";

export const GENERATOR_VERSION = "0.1.0";
export const MCU_VERSION = "0.4.0";

const isObject = (v) => v != null && typeof v === "object" && !Array.isArray(v);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const sanitizeHue = (h) => ((h % 360) + 360) % 360;

/**
 * Merges a caller's config over the defaults. Palettes and roles are replaced one entry at a time (null removes
 * one); harmonize is merged key by key; tones and each list of checks are replaced whole.
 */
export function resolveConfig(config = {}) {
  if (!isObject(config)) throw new PaletteConfigError("config-not-object");
  const entries = (base, over) => {
    const out = { ...base };
    for (const [k, v] of Object.entries(over ?? {})) {
      if (v === null) delete out[k];
      else out[k] = v;
    }
    return out;
  };
  return {
    palettes: entries(DEFAULT_CONFIG.palettes, config.palettes),
    harmonize: { ...DEFAULT_CONFIG.harmonize, ...(config.harmonize ?? {}) },
    tones: config.tones ?? DEFAULT_CONFIG.tones,
    roles: entries(DEFAULT_CONFIG.roles, config.roles),
    checks: { ...DEFAULT_CONFIG.checks, ...(config.checks ?? {}) },
  };
}

function number(value, where, { min = -Infinity, max = Infinity } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new PaletteConfigError("invalid-number", { where, value, min, max });
  }
  return value;
}

function checkTones(tones) {
  if (!Array.isArray(tones) || tones.length === 0) throw new PaletteConfigError("invalid-tones", { tones });
  const list = tones.map((t, i) => number(t, `tones[${i}]`, { min: 0, max: 100 }));
  return [...new Set(list)].sort((a, b) => a - b);
}

function checkBand(band, where) {
  if (!Array.isArray(band) || band.length !== 2) throw new PaletteConfigError("invalid-hue-band", { where, band });
  return band.map((h, i) => number(h, `${where}[${i}]`, { min: 0, max: 360 }));
}

/** Resolves every palette's hue and chroma, following `from` references and applying harmonization and hue bands. */
function resolvePalettes(config) {
  const { palettes, harmonize } = config;
  const done = new Map();
  const visiting = new Set();

  const resolve = (name, chain) => {
    if (done.has(name)) return done.get(name);
    const entry = palettes[name];
    if (!isObject(entry)) throw new PaletteConfigError("unknown-palette", { name, referencedBy: chain.at(-1) ?? null });
    if (visiting.has(name)) throw new PaletteConfigError("palette-cycle", { chain: [...chain, name] });
    visiting.add(name);

    const trace = [];
    let hue;
    let chroma;
    if (entry.source != null && entry.from != null) throw new PaletteConfigError("source-and-from", { palette: name });
    if (entry.source != null) {
      const hex = normalizeHex(entry.source);
      if (!hex) throw new PaletteConfigError("invalid-color", { palette: name, value: entry.source });
      const hct = Hct.fromInt(argbFromHex(hex));
      hue = hct.hue;
      chroma = entry.chroma != null ? number(entry.chroma, `palettes.${name}.chroma`, { min: 0, max: 200 }) : hct.chroma;
      trace.push({ step: "source", hex, hue: round(hct.hue), chroma: round(hct.chroma), tone: round(hct.tone) });
      if (entry.chroma != null) trace.push({ step: "chroma", chroma: round(chroma) });
    } else if (entry.from != null) {
      const base = resolve(entry.from, [...chain, name]);
      const shift = number(entry.hueShift ?? 0, `palettes.${name}.hueShift`, { min: -360, max: 360 });
      hue = sanitizeHue(base.hue + shift);
      chroma = entry.chroma != null ? number(entry.chroma, `palettes.${name}.chroma`, { min: 0, max: 200 }) : base.chroma;
      let capped = false;
      if (entry.chromaFactor != null) {
        const cap = base.chroma * number(entry.chromaFactor, `palettes.${name}.chromaFactor`, { min: 0 });
        capped = chroma > cap;
        if (capped) chroma = cap;
      }
      trace.push({ step: "derive", from: entry.from, hueShift: shift, hue: round(hue), chroma: round(chroma), capped });
    } else {
      throw new PaletteConfigError("no-source", { palette: name });
    }

    if (entry.harmonize) {
      if (harmonize.toward === name) throw new PaletteConfigError("harmonize-self", { palette: name });
      const target = resolve(harmonize.toward, [...chain, name]);
      const minChroma = number(harmonize.minChroma, "harmonize.minChroma", { min: 0 });
      if (target.chroma < minChroma) {
        trace.push({ step: "harmonize", skipped: "target-achromatic", toward: harmonize.toward, targetChroma: round(target.chroma) });
      } else {
        const amount = number(harmonize.amount, "harmonize.amount", { min: 0, max: 1 });
        const max = number(harmonize.maxRotation, "harmonize.maxRotation", { min: 0, max: 180 });
        const diff = hueDifference(hue, target.hue);
        const rotation = Math.min(diff * amount, max);
        // Material's rotationDirection: the shorter way round.
        const dir = sanitizeHue(target.hue - hue) <= 180 ? 1 : -1;
        const before = hue;
        hue = sanitizeHue(hue + dir * rotation);
        trace.push({ step: "harmonize", toward: harmonize.toward, from: round(before), to: round(hue), rotation: round(dir * rotation) });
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

/**
 * Generates tonal palettes and role colors from a config (merged over DEFAULT_CONFIG), then validates them.
 * Returns { generator, input, palettes, roles, validation }. Throws PaletteConfigError on a config it cannot use.
 */
export function generate(config = {}) {
  const input = resolveConfig(config);
  const tones = checkTones(input.tones);
  const resolved = resolvePalettes(input);

  const palettes = {};
  const tonal = {};
  for (const name of Object.keys(input.palettes)) {
    const r = resolved.get(name);
    const p = TonalPalette.fromHueAndChroma(r.hue, r.chroma);
    tonal[name] = p;
    palettes[name] = {
      hue: round(r.hue),
      chroma: round(r.chroma),
      keyColor: hexFromArgb(p.keyColor.toInt()),
      hueBand: r.hueBand,
      trace: r.trace,
      tones: Object.fromEntries(tones.map((t) => [String(t), hexFromArgb(p.tone(t))])),
    };
  }

  const roles = {};
  for (const mode of MODES) {
    roles[mode] = {};
    for (const [role, def] of Object.entries(input.roles)) {
      const ref = def?.[mode];
      if (!Array.isArray(ref) || ref.length !== 2) throw new PaletteConfigError("invalid-role", { role, mode, value: ref ?? null });
      const [palette, tone] = ref;
      if (!tonal[palette]) throw new PaletteConfigError("unknown-palette", { name: palette, referencedBy: `roles.${role}.${mode}` });
      number(tone, `roles.${role}.${mode}`, { min: 0, max: 100 });
      const argb = tonal[palette].tone(tone);
      roles[mode][role] = { palette, tone, hex: hexFromArgb(argb), lstar: round(lstarFromArgb(argb)) };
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
