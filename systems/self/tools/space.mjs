export const pxOf = (token) => (token?.$value?.unit === "rem" ? token.$value.value * 16 : token?.$value?.value);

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

export const spaceScale = ({ between, inside, unit }) => [0, ...between, ...inside].map((m) => m * unit).sort((a, b) => a - b);

export function namedSpaceProblems(tokens, rule) {
  const out = [];
  for (const [name, token] of Object.entries(tokens)) {
    if (!name.startsWith("size-space-")) continue;
    const m = pxOf(token) / rule.unit;
    if (!rule.between.includes(m)) out.push(`${name} is ${pxOf(token)}px, ${m} times size-space, not a multiple the space rule lists between components (${rule.between.join(", ")})`);
  }
  return out;
}
