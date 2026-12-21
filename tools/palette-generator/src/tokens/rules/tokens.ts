import { DEFAULT_CONFIG, type ConfigOverrides, type PaletteResult } from "../../palettes/index.ts";
import { isRecord } from "../../shared/numbers.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { TokenError, TokenFile, TokenFiles } from "../types.ts";

export const PRIMITIVE_PREFIX = "color-palette-";

export const primitiveName = (palette: string, tone: number): string => `${PRIMITIVE_PREFIX}${palette}-${tone}`;

const removeOthers = (defaults: object, own: Record<string, unknown>) => ({
  ...Object.fromEntries(Object.keys(defaults).map((k) => [k, null])),
  ...own,
});

const REQUIRED_KEYS = ["palettes", "harmonize", "tones", "roles", "checks"] as const;
const HARMONIZE_KEYS = ["toward", "amount", "maxRotation", "minChroma"] as const;

export function standaloneConfig(definition: unknown): Result<ConfigOverrides, TokenError> {
  if (!isRecord(definition)) return err({ code: "incomplete-config", detail: { missing: [...REQUIRED_KEYS] } });
  const missing: string[] = REQUIRED_KEYS.filter((k) => definition[k] == null);
  const harmonize = definition["harmonize"];
  if (isRecord(harmonize)) missing.push(...HARMONIZE_KEYS.filter((k) => harmonize[k] == null).map((k) => `harmonize.${k}`));
  if (missing.length) return err({ code: "incomplete-config", detail: { missing } });

  const palettes = definition["palettes"] as Record<string, unknown>;
  const roles = definition["roles"] as Record<string, unknown>;
  return ok({
    palettes: removeOthers(DEFAULT_CONFIG.palettes, palettes),
    harmonize: harmonize as ConfigOverrides["harmonize"],
    tones: definition["tones"] as number[],
    roles: removeOthers(DEFAULT_CONFIG.roles, roles),
    checks: { contrast: [], separation: [], distinct: null, semantic: null, ...(definition["checks"] as object) },
  } as ConfigOverrides);
}

const channel = (hex: string, i: number): number => Math.round((parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255) * 10000) / 10000;

const colorToken = (hex: string, description: string) => ({
  $type: "color",
  $value: { colorSpace: "srgb", components: [0, 1, 2].map((i) => channel(hex, i)), hex },
  $description: description,
});

const alias = (name: string): string => `{${name}}`;

function arrange(file: TokenFile, first: Record<string, unknown>): TokenFile {
  const meta = Object.entries(file).filter(([k]) => k.startsWith("$"));
  const rest = Object.entries(file).filter(([k]) => !k.startsWith("$") && !k.startsWith(PRIMITIVE_PREFIX));
  return Object.fromEntries([...meta, ...Object.entries(first), ...rest]);
}

const withValue = (token: unknown, value: string): Record<string, unknown> => ({ ...(token as Record<string, unknown>), $value: value });

export function tokenFiles(result: PaletteResult, files: TokenFiles): Result<TokenFiles, TokenError> {
  const { roles } = result.input;
  const used = new Set<string>();
  for (const role of Object.values(roles)) for (const [palette, tone] of [role.light, role.dark]) used.add(primitiveName(palette, tone));

  const primitives: Record<string, unknown> = {};
  for (const [palette, generated] of Object.entries(result.palettes)) {
    const tones = Object.keys(generated.tones)
      .map(Number)
      .toSorted((a, b) => a - b);
    for (const tone of tones) {
      const name = primitiveName(palette, tone);
      const hex = generated.tones[String(tone)];
      if (hex && used.has(name)) primitives[name] = colorToken(hex, `Tone ${tone} of the ${palette} palette.`);
    }
  }

  const base: TokenFile = { ...files.base };
  const light: TokenFile = { ...files.light };
  const dark: TokenFile = { ...files.dark };
  for (const [role, spec] of Object.entries(roles)) {
    const [lightName, darkName] = [primitiveName(...spec.light), primitiveName(...spec.dark)];
    if (role in light && role in dark) {
      light[role] = withValue(light[role], alias(lightName));
      dark[role] = withValue(dark[role], alias(darkName));
    } else if (role in base) {
      if (lightName !== darkName) return err({ code: "base-token-varies-by-mode", detail: { role, light: spec.light, dark: spec.dark } });
      base[role] = withValue(base[role], alias(lightName));
    } else {
      return err({ code: "unknown-token", detail: { role } });
    }
  }
  return ok({ base: arrange(base, primitives), light, dark });
}
