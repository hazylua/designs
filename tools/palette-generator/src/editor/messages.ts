// The page's text, by identifier. English is the source language; a translation is another catalog with the same keys.
// Placeholders are named ({name}); plurals use CLDR categories through Intl.PluralRules.
const EN = {
  "page.title": "Palette generator",
  "page.intro":
    "Tonal palettes for Self from a few source colors, in HCT, checked for contrast, separation, distinguishability and meaning in light and dark mode. Same input, same colors.",
  "page.engine": "Engine {version}, Material Color Utilities {mcu}.",
  "form.title": "Input",
  "form.palettes": "Palettes",
  "form.palette": "Palette",
  "form.kind": "Made from",
  "form.kind.source": "a source color",
  "form.kind.from": "another palette",
  "form.source": "Source",
  "form.from": "From",
  "form.hueShift": "Hue shift (degrees)",
  "form.chroma": "Chroma (empty: keep)",
  "form.chromaFactor": "Chroma cap (fraction of the base's, empty: none)",
  "form.harmonize": "Harmonize",
  "form.hueBand": "Hue band (degrees, empty: none)",
  "form.hueBand.min": "From",
  "form.hueBand.max": "To",
  "form.harmonizeSettings": "Harmonization",
  "form.harmonize.toward": "Toward",
  "form.harmonize.amount": "Amount (0 to 1)",
  "form.harmonize.maxRotation": "Most rotation (degrees)",
  "form.harmonize.minChroma": "Skip below target chroma",
  "form.tones": "Tones (0 to 100, comma-separated)",
  "form.advanced": "Roles and checks (JSON)",
  "form.reset": "Reset to defaults",
  "result.title": "Result",
  "result.passed": "All error-level checks pass.",
  "result.failed": "{count, plural, one {# check fails} other {# checks fail}} at error level.",
  "result.warnings": "{count, plural, =0 {No warnings.} one {# warning.} other {# warnings.}}",
  "result.configError": "The input can't be used: {code}. {detail}",
  "palettes.title": "Palettes",
  "palettes.name": "Palette",
  "palettes.hue": "Hue",
  "palettes.chroma": "Chroma",
  "palettes.key": "Key color",
  "trace.title": "How each palette was made",
  "trace.source": "Source {hex}: hue {hue}, chroma {chroma}, tone {tone}.",
  "trace.chroma": "Chroma set to {chroma}.",
  "trace.derive": "From {from}, hue shifted {hueShift}°: hue {hue}, chroma {chroma}{capped}.",
  "trace.derive.capped": " (capped)",
  "trace.harmonize": "Harmonized toward {toward}: hue {from} → {to} ({rotation}°).",
  "trace.harmonize.skipped": "Not harmonized: {toward} has chroma {targetChroma}, too low to have a meaningful hue.",
  "trace.hueBand": "Hue {from} is outside {min}–{max}, moved to {to}.",
  "roles.title": "Roles",
  "roles.role": "Role",
  "roles.palette": "Palette",
  "roles.tone": "Tone",
  "roles.color": "Color",
  "mode.light": "Light",
  "mode.dark": "Dark",
  "checks.title": "Checks",
  "checks.check": "Check",
  "checks.mode": "Mode",
  "checks.subject": "Roles",
  "checks.measured": "Measured",
  "checks.required": "Required",
  "checks.level": "Level",
  "checks.result": "Result",
  "checks.ok": "pass",
  "checks.fail": "fail",
  "checks.onlyFailures": "Show failures only",
  "check.contrast": "Contrast",
  "check.separation": "Tone separation",
  "check.distinct": "Distinguishable ({vision})",
  "check.semantic": "Hue keeps its meaning",
  "vision.typical": "typical vision",
  "vision.protanopia": "protanopia",
  "vision.deuteranopia": "deuteranopia",
  "vision.tritanopia": "tritanopia",
  "level.error": "error",
  "level.warning": "warning",
  "measure.ratio": "{value}:1",
  "measure.semantic": "hue {hue}, chroma {chroma}",
  "required.semantic": "hue {min}–{max} ±{tolerance}, chroma ≥ {minChroma}",
  "output.title": "Output",
  "output.copy": "Copy JSON",
  "output.copied": "Copied",
  "output.copyFailed": "Copy failed",
  "output.download": "Download JSON",
  "output.config": "Your changes to the defaults (shareable: the page's address carries them)",
  "access.title": "Use it from code or an AI assistant",
  "access.intro": "The same generator answers JSON over HTTP and as an MCP server. Every operation takes GET with query parameters or POST with a JSON body.",
  "access.openapi": "OpenAPI description of the endpoints",
  "access.llms": "Plain-text guide for language models",
  "access.mcp": "MCP server (Streamable HTTP), for AI clients: add this address as a remote MCP server",
  "access.example": "Example: generate palettes from a blue primary",
} as const;

export type MessageId = keyof typeof EN;
type Catalog = Record<MessageId, string>;
const CATALOGS: Record<string, Catalog> = { en: EN };

export type Translate = (id: MessageId, vars?: Record<string, unknown>) => string;

export function createTranslator(locale = "en"): Translate {
  const catalog = CATALOGS[locale] ?? EN;
  const plural = new Intl.PluralRules(locale);
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const fmt = (v: unknown): string => (typeof v === "number" ? num.format(v) : String(v));
  return (id, vars = {}) => {
    const text = catalog[id];
    // {name, plural, =0 {...} one {...} other {...}}: # is the formatted number.
    const withPlurals = text.replace(/\{(\w+), plural, ((?:[=\w]+ \{[^}]*\} ?)+)\}/g, (_, name: string, cases: string) => {
      const n = Number(vars[name]);
      const options = Object.fromEntries([...cases.matchAll(/([=\w]+) \{([^}]*)\}/g)].map((m) => [m[1], m[2]]));
      const chosen = options[`=${n}`] ?? options[plural.select(n)] ?? options["other"] ?? "";
      return chosen.replace(/#/g, fmt(n));
    });
    return withPlurals.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? fmt(vars[name]) : m));
  };
}
