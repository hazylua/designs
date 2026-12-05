// Checks generated role colors against the config's checks, in every mode. Each result says what was measured, what
// was required and at which level, so a failure can be traced to the roles, palettes and tones involved.
import { Hct } from "../../../vendor/material-color-utilities/hct/hct.js";
import { round } from "../../shared/numbers.ts";
import type { CheckResult, Checks, GeneratedPalette, HueBand, Level, Mode, RoleColor, Validation, Vision } from "../types.ts";
import { argbFromHex, contrastRatio, distance, hueInBand, isCvdType, simulateCvd } from "./color.ts";
import { ConfigProblem } from "./problem.ts";

const LEVELS: readonly unknown[] = ["error", "warning"] satisfies Level[];
const MODES: readonly Mode[] = ["light", "dark"];

function level(value: unknown, where: string): Level {
  if (!LEVELS.includes(value)) throw new ConfigProblem("invalid-level", { where, value });
  return value as Level;
}

type Generated = { palettes: Record<string, GeneratedPalette>; roles: Record<Mode, Record<string, RoleColor>>; checks: Checks };

/**
 * Returns { passed, counts: { error, warning }, results }. `passed` is false when any check at level "error" fails.
 * Throws ConfigProblem when a check names a role that does not exist, an unknown level or an unknown deficiency.
 */
export function validate({ palettes, roles, checks }: Generated): Validation {
  const results: CheckResult[] = [];
  const role = (mode: Mode, name: string, where: string): RoleColor => {
    const r = roles[mode][name];
    if (!r) throw new ConfigProblem("unknown-role", { name, referencedBy: where });
    return r;
  };

  for (const mode of MODES) {
    for (const [i, c] of (checks.contrast ?? []).entries()) {
      const where = `checks.contrast[${i}]`;
      const fg = role(mode, c.fg, where);
      const bg = role(mode, c.bg, where);
      const ratio = contrastRatio(argbFromHex(fg.hex), argbFromHex(bg.hex));
      results.push({
        check: "contrast",
        mode,
        level: level(c.level ?? "error", where),
        ok: ratio >= c.min,
        roles: [c.fg, c.bg],
        measured: round(ratio),
        required: c.min,
      });
    }

    for (const [i, c] of (checks.separation ?? []).entries()) {
      const where = `checks.separation[${i}]`;
      const delta = Math.abs(role(mode, c.a, where).lstar - role(mode, c.b, where).lstar);
      results.push({
        check: "separation",
        mode,
        level: level(c.level ?? "error", where),
        ok: delta >= c.min,
        roles: [c.a, c.b],
        measured: round(delta),
        required: c.min,
      });
    }

    const d = checks.distinct;
    if (d) {
      const names = d.roles ?? [];
      const visions: Vision[] = ["typical"];
      for (const v of d.cvd ?? []) {
        if (!isCvdType(v)) throw new ConfigProblem("unknown-cvd", { value: v });
        visions.push(v);
      }
      for (let a = 0; a < names.length; a++) {
        for (let b = a + 1; b < names.length; b++) {
          const [nameA, nameB] = [names[a] ?? "", names[b] ?? ""];
          const ca = argbFromHex(role(mode, nameA, "checks.distinct").hex);
          const cb = argbFromHex(role(mode, nameB, "checks.distinct").hex);
          for (const vision of visions) {
            const dist = vision === "typical" ? distance(ca, cb) : distance(simulateCvd(ca, vision), simulateCvd(cb, vision));
            const required = vision === "typical" ? d.min : d.minCvd;
            results.push({
              check: "distinct",
              mode,
              vision,
              level: level((vision === "typical" ? d.level : d.levelCvd) ?? "error", "checks.distinct"),
              ok: dist >= required,
              roles: [nameA, nameB],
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
      const band = palettes[r.palette]?.hueBand;
      if (!band) throw new ConfigProblem("no-hue-band", { role: name, palette: r.palette });
      const hct = Hct.fromInt(argbFromHex(r.hex));
      const tolerance = sem?.hueTolerance ?? 0;
      const minChroma = sem?.minChroma ?? 0;
      const widened: HueBand = [(band[0] - tolerance + 360) % 360, (band[1] + tolerance) % 360];
      const ok = hct.chroma >= minChroma && hueInBand(hct.hue, widened);
      results.push({
        check: "semantic",
        mode,
        level: level(sem?.level ?? "error", "checks.semantic"),
        ok,
        roles: [name],
        measured: { hue: round(hct.hue), chroma: round(hct.chroma) },
        required: { band, tolerance, minChroma },
      });
    }
  }

  const failed = results.filter((r) => !r.ok);
  return {
    passed: !failed.some((r) => r.level === "error"),
    counts: { error: failed.filter((r) => r.level === "error").length, warning: failed.filter((r) => r.level === "warning").length },
    results,
  };
}
