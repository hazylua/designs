// Color math the engine needs beyond HCT itself: parsing, WCAG contrast, color vision deficiency simulation and
// CAM16-UCS distance. Plain functions on ARGB integers, the representation Material Color Utilities uses.
import { Cam16 } from "../vendor/material-color-utilities/hct/cam16.js";
import { argbFromLinrgb, linearized } from "../vendor/material-color-utilities/utils/color_utils.js";
import { hexFromArgb } from "../vendor/material-color-utilities/utils/string_utils.js";

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Returns `#rrggbb` in lowercase, or null when the value is not a 3 or 6 digit hex color. */
export function normalizeHex(value) {
  if (typeof value !== "string") return null;
  const m = HEX.exec(value.trim());
  if (!m) return null;
  const d = m[1].toLowerCase();
  return `#${d.length === 3 ? [...d].map((c) => c + c).join("") : d}`;
}

/** ARGB from a hex string already checked by normalizeHex. */
export function argbFromHex(hex) {
  return (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;
}

export { hexFromArgb };

const channels = (argb) => [(argb >> 16) & 0xff, (argb >> 8) & 0xff, argb & 0xff];

/** WCAG 2 relative luminance, 0 to 1. */
export function luminance(argb) {
  const [r, g, b] = channels(argb).map((c) => linearized(c) / 100);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two colors, 1 to 21, order-independent. */
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Machado, Oliveira and Fernandes (2009), severity 1.0, applied to linear sRGB.
const CVD = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
export const CVD_TYPES = Object.keys(CVD);

/** The color as seen with the given deficiency. Throws on an unknown type. */
export function simulateCvd(argb, type) {
  const m = CVD[type];
  if (!m) throw new Error(`unknown color vision deficiency: ${type}`);
  const lin = channels(argb).map(linearized); // 0 to 100
  const out = m.map((row) => Math.min(100, Math.max(0, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])));
  return argbFromLinrgb(out) >>> 0;
}

/** Perceptual distance in CAM16-UCS (ΔE′). About 1 is a just-noticeable difference. */
export function distance(a, b) {
  return Cam16.fromInt(a).distance(Cam16.fromInt(b));
}

/** Smallest angle between two hues, 0 to 180. */
export function hueDifference(a, b) {
  return 180 - Math.abs(Math.abs(a - b) - 180);
}

/** True when the hue lies in [min, max], read clockwise, so [340, 20] wraps through 0. */
export function hueInBand(hue, [min, max]) {
  return min <= max ? hue >= min && hue <= max : hue >= min || hue <= max;
}
