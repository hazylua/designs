// Checks generated role colors against the config's checks, in every mode. Each result says what was measured, what
// was required and at which level, so a failure can be traced to the roles, palettes and tones involved.
import { Hct } from "../vendor/material-color-utilities/hct/hct.js";
import { argbFromHex, contrastRatio, CVD_TYPES, distance, hueInBand, simulateCvd } from "./color.mjs";
import { MODES, PaletteConfigError } from "./errors.mjs";

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const LEVELS = ["error", "warning"];

/**
 * Returns { passed, counts: { error, warning }, results }. `passed` is false when any check at level "error" fails.
 * Throws PaletteConfigError when a check names a role that does not exist or an unknown level or deficiency.
 */
export function validate({ palettes, roles, checks }) {
  const results = [];
  const role = (mode, name, where) => {
    const r = roles[mode][name];
    if (!r) throw new PaletteConfigError("unknown-role", { name, referencedBy: where });
    return r;
  };
  const level = (value, where) => {
    if (!LEVELS.includes(value)) throw new PaletteConfigError("invalid-level", { where, value });
    return value;
  };

  for (const mode of MODES) {
    for (const [i, c] of (checks.contrast ?? []).entries()) {
      const where = `checks.contrast[${i}]`;
      const fg = role(mode, c.fg, where);
      const bg = role(mode, c.bg, where);
      const ratio = contrastRatio(argbFromHex(fg.hex), argbFromHex(bg.hex));
      results.push({ check: "contrast", mode, level: level(c.level ?? "error", where), ok: ratio >= c.min, roles: [c.fg, c.bg], measured: round(ratio), required: c.min });
    }

    for (const [i, c] of (checks.separation ?? []).entries()) {
      const where = `checks.separation[${i}]`;
      const delta = Math.abs(role(mode, c.a, where).lstar - role(mode, c.b, where).lstar);
      results.push({ check: "separation", mode, level: level(c.level ?? "error", where), ok: delta >= c.min, roles: [c.a, c.b], measured: round(delta), required: c.min });
    }

    const d = checks.distinct;
    if (d) {
      const names = d.roles ?? [];
      const visions = ["typical", ...(d.cvd ?? [])];
      for (const v of visions) {
        if (v !== "typical" && !CVD_TYPES.includes(v)) throw new PaletteConfigError("unknown-cvd", { value: v });
      }
      for (let a = 0; a < names.length; a++) {
        for (let b = a + 1; b < names.length; b++) {
          const ca = argbFromHex(role(mode, names[a], "checks.distinct").hex);
          const cb = argbFromHex(role(mode, names[b], "checks.distinct").hex);
          for (const vision of visions) {
            const typical = vision === "typical";
            const dist = typical ? distance(ca, cb) : distance(simulateCvd(ca, vision), simulateCvd(cb, vision));
            const required = typical ? d.min : d.minCvd;
            results.push({
              check: "distinct",
              mode,
              vision,
              level: level((typical ? d.level : d.levelCvd) ?? "error", "checks.distinct"),
              ok: dist >= required,
              roles: [names[a], names[b]],
              measured: round(dist),
              required,
            });
          }
        }
      }
    }

    const sem = checks.semantic;
    for (const name of sem?.roles ?? []) {
      const r = role(mode, name, "checks.semantic");
      const band = palettes[r.palette].hueBand;
      if (!band) throw new PaletteConfigError("no-hue-band", { role: name, palette: r.palette });
      const hct = Hct.fromInt(argbFromHex(r.hex));
      const tol = sem.hueTolerance ?? 0;
      const widened = [(band[0] - tol + 360) % 360, (band[1] + tol) % 360];
      const ok = hct.chroma >= (sem.minChroma ?? 0) && hueInBand(hct.hue, widened);
      results.push({ check: "semantic", mode, level: level(sem.level ?? "error", "checks.semantic"), ok, roles: [name], measured: { hue: round(hct.hue), chroma: round(hct.chroma) }, required: { band, tolerance: tol, minChroma: sem.minChroma ?? 0 } });
    }
  }

  const failed = results.filter((r) => !r.ok);
  return {
    passed: !failed.some((r) => r.level === "error"),
    counts: { error: failed.filter((r) => r.level === "error").length, warning: failed.filter((r) => r.level === "warning").length },
    results,
  };
}
