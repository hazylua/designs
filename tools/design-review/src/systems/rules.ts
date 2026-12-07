import type { Focus, Resolution } from "./types.ts";

export type Differences = { tokens: string[]; components: string[]; colors: boolean };

/**
 * What changed between two resolutions of a system: tokens with a new value in any combination, and components whose
 * data changed. Tokens that only other tokens follow (primitives) are left out: the tokens that follow them are what a
 * reader sees.
 */
export function differences(before: Resolution, after: Resolution): Differences {
  const followed = new Set(after.combinations.flatMap((c) => Object.values(c.tokens).flatMap((tk) => tk.alias ?? [])));
  const changed = new Set<string>();
  after.combinations.forEach((c, i) => {
    const old = before.combinations[i]?.tokens ?? {};
    for (const [name, tk] of Object.entries(c.tokens)) if (JSON.stringify(tk.value) !== JSON.stringify(old[name]?.value)) changed.add(name);
  });
  const types = after.combinations[0]?.tokens ?? {};
  const oldComponents = new Map((before.components ?? []).map((c) => [c.name, JSON.stringify(c.data)]));
  const components = (after.components ?? []).filter((c) => oldComponents.get(c.name) !== JSON.stringify(c.data)).map((c) => c.name);
  return { tokens: [...changed].filter((n) => !followed.has(n)), components, colors: [...changed].some((n) => types[n]?.type === "color") };
}

/** What a candidate's drawing shows: the tokens it changes, the components it changes or that use a changed token,
 *  the components its pair names, and the contrast pairs when a color changed. */
export function focusOf(diff: Differences, after: Resolution, show: readonly string[] = []): Focus {
  const uses = (cells: unknown): boolean => diff.tokens.some((n) => JSON.stringify(cells).includes(`{${n}}`));
  const components = new Set([...diff.components, ...(after.components ?? []).filter((c) => uses(c.cells)).map((c) => c.name), ...show]);
  return { tokens: diff.tokens, components: [...components], contrast: diff.colors };
}

/** Whether a focus has anything to draw. */
export const drawsAnything = (focus: Focus): boolean => focus.tokens.length > 0 || focus.components.length > 0 || focus.contrast;

/** A system's tokens as CSS custom properties: its default combination, and its dark mode where it has one. `css`
 *  writes one token's value, as the system's preview does. */
export function themeCss(data: Resolution, css: (type: string, value: unknown) => string): string {
  const declare = (tokens: Record<string, { type: string; value: unknown }>): string =>
    Object.entries(tokens)
      .map(([n, tk]) => `--${n}:${css(tk.type, tk.value)}`)
      .join(";");
  const defaults = Object.fromEntries(Object.entries(data.modifiers).map(([m, v]) => [m, v.default]));
  const find = (combo: Record<string, string>) => data.combinations.find((c) => Object.entries(combo).every(([k, v]) => c.combo[k] === v));
  const mode = Object.keys(data.modifiers).find((m) => data.modifiers[m]?.contexts.includes("dark"));
  const light = find(defaults);
  const dark = mode ? find({ ...defaults, [mode]: "dark" }) : undefined;
  if (!light) return "";
  return `:root{${declare(light.tokens)}}${dark ? `@media (prefers-color-scheme:dark){:root{${declare(dark.tokens)}}}` : ""}`;
}
