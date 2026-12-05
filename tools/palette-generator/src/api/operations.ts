// What the API can do, as a table: one entry per operation. The HTTP handler, openapi.json and the MCP server are all
// built from this table, so adding an operation here adds it everywhere.
import type { z } from "zod";
import {
  argbFromHex,
  contrastRatio,
  DEFAULT_CONFIG,
  distance,
  generate,
  hexFromArgb,
  normalizeHex,
  simulateCvd,
  type ConfigOverrides,
  type CvdType,
} from "../palettes/index.ts";
import { round } from "../shared/numbers.ts";
import { err, ok, type Result } from "../shared/result.ts";
import {
  configOverrides,
  contrastInput,
  contrastOutput,
  distanceInput,
  distanceOutput,
  emptyInput,
  paletteConfig,
  paletteResult,
  simulateInput,
  simulateOutput,
  type ApiError,
} from "./wire.ts";

export type Operation<I extends z.ZodType = z.ZodType, O extends z.ZodType = z.ZodType> = {
  /** The MCP tool's name and the OpenAPI operationId. */
  name: string;
  /** Below the API's root: `api/<path>`. */
  path: string;
  title: string;
  description: string;
  input: I;
  output: O;
  /**
   * How a GET request carries the input: "fields" maps each query parameter to the input field of the same name;
   * { json } reads the whole input as JSON from that one parameter.
   */
  query: "fields" | { json: string };
  run: (input: z.infer<I>) => Result<z.infer<O>, ApiError>;
};

const define = <I extends z.ZodType, O extends z.ZodType>(op: Operation<I, O>): Operation => op as unknown as Operation;

/** Normalizes a color the caller sent, or returns invalid-color naming the field. */
function parseHex(field: string, value: string): Result<{ hex: string; argb: number }, ApiError> {
  const hex = normalizeHex(value);
  return hex ? ok({ hex, argb: argbFromHex(hex) }) : err({ code: "invalid-color", detail: { field, value } });
}

/** The input a GET request carries, in the shape a POST body has, before validation. */
export function inputFromQuery(op: Operation, query: URLSearchParams): unknown {
  if (op.query === "fields") return Object.fromEntries(query);
  const raw = query.get(op.query.json);
  if (raw == null) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return raw; // not JSON: schema validation reports it
  }
}

export const OPERATIONS: readonly Operation[] = [
  define({
    name: "getDefaults",
    path: "defaults",
    title: "Get the default config",
    description:
      "Returns the complete default config: Self's palettes (primary, secondary, tertiary, neutral, neutralVariant, danger, warning, success), harmonization, tones, roles and checks. generatePalettes merges changes over it.",
    input: emptyInput,
    output: paletteConfig,
    query: "fields",
    run: () => ok(DEFAULT_CONFIG),
  }),
  define({
    name: "generatePalettes",
    path: "generate",
    title: "Generate and check palettes",
    description:
      'Generates tonal palettes in HCT from source colors, resolves role colors for light and dark mode, and checks contrast, tonal separation, distinguishability (including simulated color vision deficiencies) and status-hue meaning. Pass only what differs from the defaults: {"palettes":{"primary":{"source":"#2a78d6"}}} changes the brand color and keeps the rest. Failed checks are reported in validation, not as an error. Deterministic: the same input gives the same colors. Over GET, pass the config as JSON in the "config" query parameter.',
    input: configOverrides,
    output: paletteResult,
    query: { json: "config" },
    run: (input) => {
      const result = generate(input as ConfigOverrides);
      return result.ok ? result : err({ code: result.error.code, detail: result.error.detail });
    },
  }),
  define({
    name: "measureContrast",
    path: "contrast",
    title: "Measure contrast",
    description: "WCAG 2 contrast ratio between two colors, and which WCAG thresholds it meets.",
    input: contrastInput,
    output: contrastOutput,
    query: "fields",
    run: ({ foreground, background }) => {
      const fg = parseHex("foreground", foreground);
      if (!fg.ok) return fg;
      const bg = parseHex("background", background);
      if (!bg.ok) return bg;
      const ratio = contrastRatio(fg.value.argb, bg.value.argb);
      return ok({
        foreground: fg.value.hex,
        background: bg.value.hex,
        ratio: round(ratio),
        wcag: { aaText: ratio >= 4.5, aaLargeText: ratio >= 3, aaaText: ratio >= 7, aaaLargeText: ratio >= 4.5, nonText: ratio >= 3 },
      });
    },
  }),
  define({
    name: "measureDistance",
    path: "distance",
    title: "Measure perceptual distance",
    description:
      "CAM16-UCS distance (ΔE′) between two colors, with typical vision and with protanopia, deuteranopia and tritanopia simulated. The generator requires 10 between status colors with typical vision and 5 with a deficiency.",
    input: distanceInput,
    output: distanceOutput,
    query: "fields",
    run: ({ a, b }) => {
      const ca = parseHex("a", a);
      if (!ca.ok) return ca;
      const cb = parseHex("b", b);
      if (!cb.ok) return cb;
      const [x, y] = [ca.value.argb, cb.value.argb];
      const seenWith = (t: CvdType) => round(distance(simulateCvd(x, t), simulateCvd(y, t)));
      return ok({
        a: ca.value.hex,
        b: cb.value.hex,
        distance: {
          typical: round(distance(x, y)),
          protanopia: seenWith("protanopia"),
          deuteranopia: seenWith("deuteranopia"),
          tritanopia: seenWith("tritanopia"),
        },
      });
    },
  }),
  define({
    name: "simulateColorVision",
    path: "simulate",
    title: "Simulate color vision deficiencies",
    description: "A color as seen with protanopia, deuteranopia and tritanopia (Machado et al. 2009, full severity, on sRGB).",
    input: simulateInput,
    output: simulateOutput,
    query: "fields",
    run: ({ color }) => {
      const c = parseHex("color", color);
      if (!c.ok) return c;
      const seenWith = (t: CvdType) => hexFromArgb(simulateCvd(c.value.argb, t));
      return ok({
        color: c.value.hex,
        simulated: { protanopia: seenWith("protanopia"), deuteranopia: seenWith("deuteranopia"), tritanopia: seenWith("tritanopia") },
      });
    },
  }),
];
