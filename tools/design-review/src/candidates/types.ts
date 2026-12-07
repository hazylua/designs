// What a candidate is: data, never code. A pair is two candidates for one prompt, and a plan is a session's rounds,
// one pair each, written up front; see plan.schema.json, which these schemas follow.
import { z } from "zod";

export const SIDES = ["a", "b"] as const;
export type Side = (typeof SIDES)[number];

/** The files of a system a candidate can give whole: a component, the palettes, or an interface (a whole screen). */
export const FILE_PATH = /^(components\/[a-z0-9-]+\.json|palettes\.json|examples\/[a-z0-9-]+\.interface\.json)$/;
export const NAME = /^[a-z0-9-]+$/;

export const tokenChangeSchema = z.strictObject(
  { file: z.string(), token: z.string(), $value: z.json() },
  { error: "a token change is { file, token, $value }" },
);

export const candidateSchema = z
  .strictObject({
    by: z.string({ error: 'say who made it: "hand" or a model\'s name' }).min(1, 'say who made it: "hand" or a model\'s name'),
    note: z.string({ error: "a note is text" }).optional(),
    files: z
      .record(
        z.string().regex(FILE_PATH, "not a file a candidate can change (components/<name>.json, palettes.json or examples/<name>.interface.json)"),
        z.record(z.string(), z.json(), { error: "the whole file, as an object" }),
      )
      .optional(),
    tokens: z.array(tokenChangeSchema).optional(),
  })
  .refine((c) => c.files !== undefined || c.tokens !== undefined, "it changes nothing: give files, tokens or both");

/** One round of a plan: a pair of candidates for one prompt. */
export const pairSchema = z.strictObject({
  prompt: z.string({ error: "say what to produce" }).trim().min(1, "say what to produce"),
  show: z.array(z.string().regex(NAME, "a component name")).optional(),
  candidates: z.strictObject({ a: candidateSchema, b: candidateSchema }, { error: "exactly a and b" }),
});

export const MAX_ROUNDS = 20;

/** A session's rounds for one theme, as an agent proposes them or a person writes them in plans/. */
export const planSchema = z.strictObject({
  $schema: z.string().optional(),
  system: z.string({ error: "name a folder in systems/" }).regex(NAME, "name a folder in systems/"),
  title: z.string({ error: "name the session in a few words" }).trim().min(1, "name the session in a few words").max(120),
  prompt: z.string({ error: "say what the session is about" }).trim().min(1, "say what the session is about"),
  rounds: z.array(pairSchema).min(1, "give at least one round").max(MAX_ROUNDS, `give at most ${MAX_ROUNDS} rounds`),
});

export type TokenChange = z.infer<typeof tokenChangeSchema>;
export type Candidate = z.infer<typeof candidateSchema>;
export type Pair = z.infer<typeof pairSchema>;
export type Plan = z.infer<typeof planSchema>;

/** Changes to a system: whole files by path, and token value changes. */
export type Changes = { files: NonNullable<Candidate["files"]>; tokens: TokenChange[] };

/** A value a candidate sets, by JSON Pointer into the candidate. */
export type PanelValue = { path: string; value: null | boolean | number | string };
