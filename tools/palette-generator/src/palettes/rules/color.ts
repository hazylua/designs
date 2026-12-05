// Color math the engine needs beyond HCT itself: parsing, WCAG contrast, color vision deficiency simulation and
// CAM16-UCS distance. Plain functions on ARGB integers, the representation Material Color Utilities uses.
import { Cam16 } from "../../../vendor/material-color-utilities/hct/cam16.js";
import { argbFromLinrgb, linearized } from "../../../vendor/material-color-utilities/utils/color_utils.js";
import { hexFromArgb as mcuHexFromArgb } from "../../../vendor/material-color-utilities/utils/string_utils.js";
import type { CvdType } from "../types.ts";

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Returns `#rrggbb` in lowercase, or null when the value is not a 3 or 6 digit hex color. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = HEX.exec(value.trim())?.[1]?.toLowerCase();
  if (digits == null) return null;
  return `#${digits.length === 3 ? [...digits].map((c) => c + c).join("") : digits}`;
}

/** ARGB from a hex string already checked by normalizeHex. */
export function argbFromHex(hex: string): number {
  return (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;
}

/** `#rrggbb` from ARGB. */
export const hexFromArgb = (argb: number): string => mcuHexFromArgb(argb);

const channels = (argb: number): [number, number, number] => [(argb >> 16) & 0xff, (argb >> 8) & 0xff, argb & 0xff];

/** WCAG 2 relative luminance, 0 to 1. */
export function luminance(argb: number): number {
  const [r, g, b] = channels(argb).map((c) => linearized(c) / 100) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two colors, 1 to 21, order-independent. */
export function contrastRatio(a: number, b: number): number {
  const hi = Math.max(luminance(a), luminance(b));
  const lo = Math.min(luminance(a), luminance(b));
  return (hi + 0.05) / (lo + 0.05);
}

type Matrix = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];

// Machado, Oliveira and Fernandes (2009), severity 1.0, applied to linear sRGB.
const CVD: Record<CvdType, Matrix> = {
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
export const CVD_TYPES = Object.keys(CVD) as CvdType[];

export const isCvdType = (value: unknown): value is CvdType => typeof value === "string" && Object.hasOwn(CVD, value);

/** The color as seen with the given deficiency. */
export function simulateCvd(argb: number, type: CvdType): number {
  const lin = channels(argb).map(linearized); // 0 to 100
  const out = CVD[type].map((row) => Math.min(100, Math.max(0, row[0] * (lin[0] ?? 0) + row[1] * (lin[1] ?? 0) + row[2] * (lin[2] ?? 0))));
  return argbFromLinrgb(out) >>> 0;
}

/** Perceptual distance in CAM16-UCS (ΔE′). About 1 is a just-noticeable difference. */
export function distance(a: number, b: number): number {
  return Cam16.fromInt(a).distance(Cam16.fromInt(b));
}

/** Smallest angle between two hues, 0 to 180. */
export function hueDifference(a: number, b: number): number {
  return 180 - Math.abs(Math.abs(a - b) - 180);
}

/** True when the hue lies in [min, max], read clockwise, so [340, 20] wraps through 0. */
export function hueInBand(hue: number, [min, max]: readonly [number, number]): boolean {
  return min <= max ? hue >= min && hue <= max : hue >= min || hue <= max;
}
