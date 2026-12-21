import type { PaletteConfig } from "../types.ts";

const WCAG_TEXT_CONTRAST = 4.5;
const WCAG_NON_TEXT_CONTRAST = 3;

export const DEFAULT_CONFIG: PaletteConfig = {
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

  harmonize: { toward: "primary", amount: 0.5, maxRotation: 15, minChroma: 8 },

  tones: [0, 4, 6, 10, 12, 17, 20, 22, 24, 30, 40, 50, 60, 70, 80, 87, 90, 92, 94, 95, 96, 98, 99, 100],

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
    danger: { light: ["danger", 40], dark: ["danger", 70] },
    onDanger: { light: ["danger", 100], dark: ["danger", 20] },
    warning: { light: ["warning", 40], dark: ["warning", 80] },
    success: { light: ["success", 40], dark: ["success", 80] },
  },

  checks: {
    contrast: [
      { fg: "text", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "text", bg: "surfaceContainer", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "textMuted", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "primary", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "onPrimary", bg: "primary", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "secondary", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "tertiary", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "danger", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "onDanger", bg: "danger", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "warning", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "success", bg: "surface", min: WCAG_TEXT_CONTRAST, level: "error" },
      { fg: "outline", bg: "surface", min: WCAG_NON_TEXT_CONTRAST, level: "error" },
    ],
    separation: [{ a: "surface", b: "surfaceContainer", min: 3, level: "error" }],
    distinct: {
      roles: ["primary", "danger", "warning", "success"],
      min: 10,
      level: "error",
      cvd: ["protanopia", "deuteranopia", "tritanopia"],
      minCvd: 5,
      levelCvd: "warning",
    },
    semantic: { roles: ["danger", "warning", "success"], hueTolerance: 5, minChroma: 5 },
  },
};
