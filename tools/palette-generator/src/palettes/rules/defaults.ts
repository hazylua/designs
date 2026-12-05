// The default configuration. Every value the generator uses is here or in the caller's config: nothing in the engine
// picks a color or a threshold on its own. A caller's config is merged over this one key by key (see resolveConfig).
import type { PaletteConfig } from "../types.ts";

export const DEFAULT_CONFIG: PaletteConfig = {
  // How a palette is made. A palette has either a `source` color or is derived `from` another palette.
  //   source       a #rrggbb color; the palette takes its hue and chroma (its tone is irrelevant: every tone is generated)
  //   from         the palette to derive from; must be defined in this object, else it is an error
  //   hueShift     degrees added to the hue of `from`
  //   chroma       with source, replaces the source's chroma; with from, the chroma to use (else that of `from`)
  //   chromaFactor with from, caps the chroma at this fraction of the chroma of `from`, so a grey identity never
  //                gains color it did not have, and a vivid one keeps its secondary colors quieter than itself
  //   harmonize    rotate the hue toward `harmonize.toward` (see below)
  //   hueBand      [min, max] HCT hue degrees the palette must stay in; a hue outside is moved to the nearest edge.
  //                It is what keeps a status color meaning what it means after harmonization.
  // The primary source is Self's brand haze (#5b6270), the one chromatic color of its identity today. The status
  // sources are Self 17's light status colors. secondary and tertiary follow Material 3's tonal spot (primary 36,
  // secondary 16, tertiary hue + 60 at 24), kept in the same proportion to the primary when it is quieter than 36.
  // The neutrals are lower than Material's 4 and 8 because Self's surfaces are restrained (Self 17 uses chroma 0).
  palettes: {
    primary: { source: "#5b6270" },
    secondary: { from: "primary", hueShift: 0, chroma: 16, chromaFactor: 0.44 },
    tertiary: { from: "primary", hueShift: 60, chroma: 24, chromaFactor: 0.67 },
    neutral: { from: "primary", hueShift: 0, chroma: 2, chromaFactor: 1 },
    neutralVariant: { from: "primary", hueShift: 0, chroma: 6, chromaFactor: 1 },
    danger: { source: "#b3261e", harmonize: true, hueBand: [10, 40] },
    warning: { source: "#835a00", harmonize: true, hueBand: [60, 95] },
    success: { source: "#25683f", harmonize: true, hueBand: [130, 170] },
  },

  // Material 3's harmonization, with its two constants exposed: rotate by `amount` of the hue difference, at most
  // `maxRotation` degrees. Below `minChroma` the target's hue is noise (a grey has no meaningful hue), so nothing is
  // rotated and the result says why.
  harmonize: { toward: "primary", amount: 0.5, maxRotation: 15, minChroma: 8 },

  // HCT tones generated for every palette. Tone is CIE L*, 0 black to 100 white. Material 3's set, which is dense at
  // both ends where surfaces live. Any list of numbers from 0 to 100 works.
  tones: [0, 4, 6, 10, 12, 17, 20, 22, 24, 30, 40, 50, 60, 70, 80, 87, 90, 92, 94, 95, 96, 98, 99, 100],

  // Roles: a palette and a tone per mode. Only what the checks need; naming the full role set is phase 2B's work.
  roles: {
    surface: { light: ["neutral", 98], dark: ["neutral", 6] },
    surfaceContainer: { light: ["neutral", 94], dark: ["neutral", 12] },
    text: { light: ["neutral", 10], dark: ["neutral", 90] },
    textMuted: { light: ["neutralVariant", 30], dark: ["neutralVariant", 80] },
    outline: { light: ["neutralVariant", 50], dark: ["neutralVariant", 60] },
    primary: { light: ["primary", 40], dark: ["primary", 80] },
    onPrimary: { light: ["primary", 100], dark: ["primary", 20] },
    secondary: { light: ["secondary", 40], dark: ["secondary", 80] },
    tertiary: { light: ["tertiary", 40], dark: ["tertiary", 80] },
    // Dark danger sits lower than the other status roles (Self 17's is tone 66): at 80 it is a pastel too close to
    // warning's, 9 apart, and 3 from success under deuteranopia.
    danger: { light: ["danger", 40], dark: ["danger", 70] },
    onDanger: { light: ["danger", 100], dark: ["danger", 20] },
    warning: { light: ["warning", 40], dark: ["warning", 80] },
    success: { light: ["success", 40], dark: ["success", 80] },
  },

  // What the result is checked against, in both modes. level "error" fails the run; "warning" is reported only.
  checks: {
    // WCAG 2 contrast ratio. 4.5 for text, 3 for marks and boundaries.
    contrast: [
      { fg: "text", bg: "surface", min: 4.5, level: "error" },
      { fg: "text", bg: "surfaceContainer", min: 4.5, level: "error" },
      { fg: "textMuted", bg: "surface", min: 4.5, level: "error" },
      { fg: "primary", bg: "surface", min: 4.5, level: "error" },
      { fg: "onPrimary", bg: "primary", min: 4.5, level: "error" },
      { fg: "secondary", bg: "surface", min: 4.5, level: "error" },
      { fg: "tertiary", bg: "surface", min: 4.5, level: "error" },
      { fg: "danger", bg: "surface", min: 4.5, level: "error" },
      { fg: "onDanger", bg: "danger", min: 4.5, level: "error" },
      { fg: "warning", bg: "surface", min: 4.5, level: "error" },
      { fg: "success", bg: "surface", min: 4.5, level: "error" },
      { fg: "outline", bg: "surface", min: 3, level: "error" },
    ],
    // Tonal separation: surfaces that sit on each other must differ by at least this many tones (L*), or the bands
    // blend.
    separation: [{ a: "surface", b: "surfaceContainer", min: 3, level: "error" }],
    // Distinguishability: CAM16-UCS distance between every pair of these roles, as seen with typical vision and
    // with each simulated color vision deficiency (Machado et al. 2009, full severity). Calibrated on Self 17: its
    // status colors and brand haze are 11.3 or more apart with typical vision, but danger and warning fall to 2.0
    // under deuteranopia. Self never carries status by color alone (an icon and text go with it), so a deficiency
    // failure is a warning.
    distinct: {
      roles: ["primary", "danger", "warning", "success"],
      min: 10,
      level: "error",
      cvd: ["protanopia", "deuteranopia", "tritanopia"],
      minCvd: 5,
      levelCvd: "warning",
    },
    // Semantic correctness: these roles must keep their palette's hueBand, within `hueTolerance` degrees because
    // gamut mapping at the ends of the tone range moves hue slightly, and must have enough chroma to read as a hue.
    semantic: { roles: ["danger", "warning", "success"], hueTolerance: 5, minChroma: 5 },
  },
};
