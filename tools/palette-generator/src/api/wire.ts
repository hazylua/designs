// Request and response shapes of the HTTP API and the MCP tools. The same Zod schemas validate requests, document
// them in openapi.json and become the MCP tools' input and output schemas, so the three can't drift apart.
import { z } from "zod";

const hex = z.string().describe('A color as "#rrggbb" or "#rgb"; the "#" is optional.');
const hexOut = z
  .string()
  .regex(/^#[0-9a-f]{6}$/)
  .describe('A color as "#rrggbb", lowercase.');
const level = z.enum(["error", "warning"]).describe('"error" fails the run; "warning" is reported only.');
const mode = z.enum(["light", "dark"]);
const cvdType = z.enum(["protanopia", "deuteranopia", "tritanopia"]);
const vision = z.enum(["typical", "protanopia", "deuteranopia", "tritanopia"]);
const hueBand = z.tuple([z.number(), z.number()]).describe("[min, max] HCT hue in degrees, read clockwise, so [340, 20] wraps through 0.");
const toneRef = z.tuple([z.string(), z.number()]).describe("[palette name, tone 0 to 100].");
const roleSpec = z.strictObject({ light: toneRef, dark: toneRef }).describe("A role's palette and tone in each mode.");

const paletteSpec = z
  .strictObject({
    source: hex.exactOptional().describe("Source color: the palette takes its hue and chroma. Use either source or from."),
    from: z.string().exactOptional().describe("Name of the palette to derive from. Use either source or from."),
    hueShift: z.number().exactOptional().describe("With from: degrees added to the base palette's hue."),
    chroma: z.number().exactOptional().describe("Chroma to use instead of the source's or the base's."),
    chromaFactor: z.number().exactOptional().describe("With from: caps chroma at this fraction of the base's chroma."),
    harmonize: z.boolean().exactOptional().describe("Rotate the hue toward harmonize.toward."),
    hueBand: hueBand.exactOptional().describe("Hue range the palette must stay in; a hue outside moves to the nearest edge."),
  })
  .describe("How a palette is made.");

const harmonizeSettings = z.strictObject({
  toward: z.string().describe("Palette that harmonized palettes rotate toward."),
  amount: z.number().describe("Fraction of the hue difference to rotate, 0 to 1."),
  maxRotation: z.number().describe("Most degrees to rotate."),
  minChroma: z.number().describe("Below this target chroma the target is grey and nothing rotates."),
});

const contrastCheck = z.strictObject({ fg: z.string(), bg: z.string(), min: z.number().describe("Minimum WCAG 2 ratio."), level: level.exactOptional() });
const separationCheck = z.strictObject({ a: z.string(), b: z.string(), min: z.number().describe("Minimum L* difference."), level: level.exactOptional() });
const distinctCheck = z.strictObject({
  roles: z.array(z.string()).exactOptional().describe("Every pair of these roles is compared."),
  min: z.number().describe("Minimum CAM16-UCS distance with typical vision."),
  level: level.exactOptional(),
  cvd: z.array(cvdType).exactOptional().describe("Deficiencies to simulate."),
  minCvd: z.number().describe("Minimum distance with a simulated deficiency."),
  levelCvd: level.exactOptional(),
});
const semanticCheck = z.strictObject({
  roles: z.array(z.string()).exactOptional().describe("Roles whose palette has a hueBand they must keep."),
  hueTolerance: z.number().exactOptional(),
  minChroma: z.number().exactOptional(),
  level: level.exactOptional(),
});
const checks = z
  .strictObject({
    contrast: z.array(contrastCheck).exactOptional(),
    separation: z.array(separationCheck).exactOptional(),
    distinct: distinctCheck.nullable().exactOptional(),
    semantic: semanticCheck.nullable().exactOptional(),
  })
  .describe("What the result is checked against, in both modes.");

export const configOverrides = z
  .strictObject({
    palettes: z.record(z.string(), paletteSpec.nullable()).exactOptional().describe("Palettes to add or replace, by name; null removes a default one."),
    harmonize: harmonizeSettings.partial().exactOptional().describe("Harmonization settings, merged key by key."),
    tones: z.array(z.number()).exactOptional().describe("Tones (0 to 100) to generate for every palette; replaces the default list."),
    roles: z.record(z.string(), roleSpec.nullable()).exactOptional().describe("Roles to add or replace, by name; null removes a default one."),
    checks: checks.exactOptional().describe("Checks by kind; each kind given replaces the default one whole."),
  })
  .describe("Changes to the default config (see getDefaults). An empty object generates the defaults.");

// A design system's palettes.json (systems/<name>/palettes.json): a complete config, with nothing left to the
// defaults, and a description and schema link of its own. Its JSON Schema is committed in the system's schemas/ folder, so the system's
// check can validate it with no dependencies; the tokens tests fail when the two differ.
export const systemPaletteConfig = z
  .strictObject({
    $schema: z.string().exactOptional().describe("Path to this schema, schemas/palettes.schema.json."),
    $description: z.string().exactOptional().describe("What the file is for."),
    palettes: z.record(z.string(), paletteSpec).describe("Every palette, by name."),
    harmonize: harmonizeSettings,
    tones: z.array(z.number()).describe("Tones (0 to 100) to generate for every palette."),
    roles: z.record(z.string(), roleSpec).describe("One role per color token, named as the token."),
    checks: checks,
  })
  .describe("A design system's palette config: every palette, setting, role and check stated.");

/** The JSON Schema of a system's palettes.json, as committed in the system's schemas/palettes.schema.json. */
export const systemPaletteSchema = (): Record<string, unknown> => ({
  ...z.toJSONSchema(systemPaletteConfig, { target: "draft-2020-12" }),
  title: "palettes.json",
});

export const paletteConfig = z
  .object({
    palettes: z.record(z.string(), paletteSpec),
    harmonize: harmonizeSettings,
    tones: z.array(z.number()),
    roles: z.record(z.string(), roleSpec),
    checks,
  })
  .describe("A complete config.");

const traceStep = z.union([
  z.object({ step: z.literal("source"), hex: hexOut, hue: z.number(), chroma: z.number(), tone: z.number() }),
  z.object({ step: z.literal("chroma"), chroma: z.number() }),
  z.object({ step: z.literal("derive"), from: z.string(), hueShift: z.number(), hue: z.number(), chroma: z.number(), capped: z.boolean() }),
  z.object({ step: z.literal("harmonize"), toward: z.string(), from: z.number(), to: z.number(), rotation: z.number() }),
  z.object({ step: z.literal("harmonize"), skipped: z.literal("target-achromatic"), toward: z.string(), targetChroma: z.number() }),
  z.object({ step: z.literal("hue-band"), band: hueBand, from: z.number(), to: z.number() }),
]);

const checkBase = { mode, level, ok: z.boolean(), roles: z.array(z.string()) };
const checkResult = z.union([
  z.object({ check: z.enum(["contrast", "separation"]), ...checkBase, measured: z.number(), required: z.number() }),
  z.object({ check: z.literal("distinct"), ...checkBase, vision, measured: z.number(), required: z.number() }),
  z.object({
    check: z.literal("semantic"),
    ...checkBase,
    measured: z.object({ hue: z.number(), chroma: z.number() }),
    required: z.object({ band: hueBand, tolerance: z.number(), minChroma: z.number() }),
  }),
]);

const roleColor = z.object({ palette: z.string(), tone: z.number(), hex: hexOut, lstar: z.number().describe("CIE L*, 0 to 100.") });

export const paletteResult = z.object({
  generator: z.object({ name: z.string(), version: z.string(), materialColorUtilities: z.string() }),
  input: paletteConfig.describe("The config used: the defaults with the overrides merged in."),
  palettes: z
    .record(
      z.string(),
      z.object({
        hue: z.number(),
        chroma: z.number(),
        keyColor: hexOut,
        hueBand: hueBand.nullable(),
        trace: z.array(traceStep).describe("Steps from the input to the final hue and chroma."),
        tones: z.record(z.string(), hexOut).describe("Color by tone."),
      }),
    )
    .describe("Tonal palettes by name."),
  roles: z.object({ light: z.record(z.string(), roleColor), dark: z.record(z.string(), roleColor) }).describe("Role colors by mode, then role name."),
  validation: z.object({
    passed: z.boolean().describe("False when any error-level check fails."),
    counts: z.object({ error: z.number(), warning: z.number() }).describe("Failed checks by level."),
    results: z.array(checkResult),
  }),
});

export const contrastInput = z.strictObject({ foreground: hex, background: hex });
export const contrastOutput = z.object({
  foreground: hexOut,
  background: hexOut,
  ratio: z.number().describe("WCAG 2 contrast ratio, 1 to 21."),
  wcag: z
    .object({ aaText: z.boolean(), aaLargeText: z.boolean(), aaaText: z.boolean(), aaaLargeText: z.boolean(), nonText: z.boolean() })
    .describe("Whether the ratio meets each WCAG 2 threshold: 4.5, 3, 7, 4.5 and 3."),
});

export const distanceInput = z.strictObject({ a: hex, b: hex });
export const distanceOutput = z.object({
  a: hexOut,
  b: hexOut,
  distance: z.record(vision, z.number()).describe("CAM16-UCS distance (ΔE′) with typical vision and each simulated deficiency. About 1 is just noticeable."),
});

export const simulateInput = z.strictObject({ color: hex });
export const simulateOutput = z.object({
  color: hexOut,
  simulated: z.record(cvdType, hexOut).describe("The color as seen with each deficiency (Machado et al. 2009, full severity)."),
});

export const emptyInput = z.strictObject({});

export const apiError = z.object({
  error: z.object({
    code: z.string().describe('A stable code: "invalid-request", "not-found", "method-not-allowed", or a config error such as "unknown-palette".'),
    detail: z.unknown().describe("What was wrong: the config path and value, or the request's validation issues."),
  }),
});
export type ApiError = z.infer<typeof apiError>["error"];
