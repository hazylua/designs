import { DEFAULT_CONFIG, MODES, type Mode, type RoleSpec } from "../../palettes/index.ts";
import { isRecord } from "../../shared/numbers.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import messages from "../messages.json" with { type: "json" };
import type { ModeFiles, ThemeConfig, ThemeResult, TokenError, TokenFile, TokenFiles } from "../types.ts";

export const PRIMITIVE_PREFIX = "color-palette-";

export const primitiveName = (role: string, mode: Mode): string => `${PRIMITIVE_PREFIX}${role.replace(/^color-/, "")}-${mode}`;

const removeOthers = (defaults: object, own: Record<string, unknown>) => ({
  ...Object.fromEntries(Object.keys(defaults).map((k) => [k, null])),
  ...own,
});

const REQUIRED_KEYS = ["harmonize", "checks", "themes"] as const;
const HARMONIZE_KEYS = ["toward", "amount", "maxRotation", "minChroma"] as const;
const THEME_KEYS = ["name", "palettes", "roles"] as const;

export function standaloneConfigs(definition: unknown): Result<ThemeConfig[], TokenError> {
  if (!isRecord(definition)) return err({ code: "incomplete-config", detail: { missing: [...REQUIRED_KEYS] } });
  const missing: string[] = REQUIRED_KEYS.filter((k) => definition[k] == null);
  const harmonize = definition["harmonize"];
  if (isRecord(harmonize)) missing.push(...HARMONIZE_KEYS.filter((k) => harmonize[k] == null).map((k) => `harmonize.${k}`));
  const themes = Object.entries((definition["themes"] ?? {}) as Record<string, Record<string, unknown>>);
  for (const [id, theme] of themes) missing.push(...THEME_KEYS.filter((k) => theme[k] == null).map((k) => `themes.${id}.${k}`));
  if (missing.length) return err({ code: "incomplete-config", detail: { missing } });
  if (!themes.length) return err({ code: "no-themes", detail: {} });

  return ok(
    themes.map(([id, theme]) => {
      const roles = theme["roles"] as Record<string, RoleSpec>;
      return {
        id,
        name: theme["name"] as string,
        config: {
          palettes: removeOthers(DEFAULT_CONFIG.palettes, theme["palettes"] as Record<string, unknown>),
          harmonize,
          tones: Object.values(roles).flatMap((role) => MODES.map((mode) => role[mode][1])),
          roles: removeOthers(DEFAULT_CONFIG.roles, roles),
          checks: { contrast: [], separation: [], distinct: null, semantic: null, ...(definition["checks"] as object) },
        } as ThemeConfig["config"],
      };
    }),
  );
}

const channel = (hex: string, i: number): number => Math.round((parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255) * 10000) / 10000;

const colorToken = (hex: string, description: string) => ({
  $type: "color",
  $value: { colorSpace: "srgb", components: [0, 1, 2].map((i) => channel(hex, i)), hex },
  $description: description,
});

const described = (id: keyof typeof messages, values: Record<string, string | number>): string =>
  messages[id].replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

const alias = (name: string): string => `{${name}}`;

const withValue = (token: unknown, value: string): Record<string, unknown> => ({ ...(token as Record<string, unknown>), $value: value });

export function tokenFiles(themes: ThemeResult[], files: ModeFiles): Result<TokenFiles, TokenError> {
  const names = Object.keys(themes[0]?.result.input.roles ?? {});
  const out: TokenFiles = { light: { ...files.light }, dark: { ...files.dark }, themes: {} };

  for (const role of names) {
    if (!(role in files.light) || !(role in files.dark)) return err({ code: "unknown-token", detail: { role } });
    for (const mode of MODES) out[mode][role] = withValue(files[mode][role], alias(primitiveName(role, mode)));
  }

  for (const { id, name, result } of themes) {
    const own = Object.keys(result.input.roles);
    const differing = [...names.filter((r) => !own.includes(r)), ...own.filter((r) => !names.includes(r))];
    if (differing.length) return err({ code: "roles-differ", detail: { theme: id, roles: differing } });

    const file: TokenFile = {
      $description: described("theme", { name }),
    };
    for (const mode of MODES)
      for (const role of names) {
        const color = result.roles[mode][role];
        if (color) file[primitiveName(role, mode)] = colorToken(color.hex, described("color", { role, mode, tone: color.tone, palette: color.palette }));
      }
    out.themes[id] = file;
  }
  return ok(out);
}
