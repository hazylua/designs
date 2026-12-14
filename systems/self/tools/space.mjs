// The space rule tokens.json states under $extensions → hazylua.self → space, read the same way by the check and by
// every implementation that draws spacing. Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
// `between` lists the multiples of size-space used anywhere, `inside` those used only within a component. No space, 0,
// is always allowed and is not listed.

/** A dimension token's value in px. */
export const pxOf = (token) => (token?.$value?.unit === "rem" ? token.$value.value * 16 : token?.$value?.value);

/**
 * The space rule from tokens.json's parsed content: { between, inside, unit } with `unit` in px, and `problems`, each a
 * sentence the check reports. With a problem, the lists are what could be read, possibly empty.
 */
export function spaceRule(tokens) {
  const problems = [];
  const rule = tokens.$extensions?.["hazylua.self"]?.space;
  const unit = pxOf(tokens["size-space"]);
  if (!rule) problems.push("tokens.json states no space rule under $extensions → hazylua.self → space");
  const list = (key) => {
    const v = rule?.[key];
    if (!Array.isArray(v) || !v.length || !v.every((n) => typeof n === "number" && Number.isFinite(n) && n > 0)) {
      if (rule) problems.push(`the space rule's ${key} is a list of positive numbers`);
      return [];
    }
    if (v.some((n, i) => i && n <= v[i - 1])) problems.push(`the space rule's ${key} is in increasing order, without repeats`);
    return v;
  };
  const between = list("between");
  const inside = list("inside");
  for (const n of inside) if (between.includes(n)) problems.push(`the space rule lists ${n} both between and inside`);
  if (!(unit > 0)) problems.push("size-space is not a positive dimension");
  return { between, inside, unit, problems };
}

/** Every value in px the scale has, from 0, `inside` included. */
export const spaceScale = ({ between, inside, unit }) => [0, ...between, ...inside].map((m) => m * unit).sort((a, b) => a - b);

/**
 * Each size-space-<role> token that is not a `between` multiple of size-space: a named space is a step of the scale,
 * never a value of its own. Each problem is a sentence.
 */
export function namedSpaceProblems(tokens, rule) {
  const out = [];
  for (const [name, token] of Object.entries(tokens)) {
    if (!name.startsWith("size-space-")) continue;
    const m = pxOf(token) / rule.unit;
    if (!rule.between.includes(m)) out.push(`${name} is ${pxOf(token)}px, ${m} times size-space, not a multiple the space rule lists between components (${rule.between.join(", ")})`);
  }
  return out;
}
