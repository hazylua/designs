// What the design systems' own tools give back, as far as this tool reads it.

export type ResolvedToken = {
  type: string;
  value: unknown;
  file: string;
  alias?: string;
};

/** What a system's `tools/check.mjs --json` prints: its version, each check section's failures, and every token in
 *  each combination of its modifiers. */
export type Resolution = {
  version: string;
  results: Array<{ name: string; fails: string[] }>;
  modifiers: Record<string, { default: string; contexts: string[] }>;
  combinations: Array<{
    combo: Record<string, string>;
    tokens: Record<string, ResolvedToken>;
  }>;
  components?: Array<{ name: string; data: unknown; cells?: unknown }>;
};

/** What a candidate's drawing shows: the tokens, the components and, with `contrast`, the contrast pairs. */
/** What a focused page draws. With `sample`, it is the one component's first example alone, as a gallery tile shows it. */
export type Focus = {
  tokens: string[];
  components: string[];
  contrast: boolean;
  sample?: boolean;
};

/** Changes tried on a copy of a system: `problems` are failures, `release` the parity section's (STYLES.md still
 *  states the old value), which keeping a change resolves as release work. */
export type Trial = {
  dir: string;
  data: Resolution;
  problems: string[];
  release: string[];
};

/** An operation a system's tools/query.mjs answers. */
export type QueryOperation = {
  name: string;
  description: string;
  input: {
    type: "object";
    properties?: Record<string, unknown>;
    [k: string]: unknown;
  };
};
