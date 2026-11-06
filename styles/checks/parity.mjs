// The specification and the code hold the same token values.
//   token-value   each value in STYLES.md's color and type tables, and its named sizes, equals tokens.css and themes/neutral.css
//   bare-type     a component names a type token, not a bare size next to its weight ("(13, 600)"), so a token change cannot miss it
// Usage: node styles/checks/parity.mjs [styles-folder]
import { join } from "node:path";
import { cli, failure, read, stylesRoot } from "./lib.mjs";

const px = (v) => {
  const m = String(v).match(/^(-?[\d.]+)(px|rem|ms)?$/);
  if (!m) return String(v);
  return m[2] === "rem" ? Number(m[1]) * 16 : Number(m[1]);
};

export function check(root = stylesRoot()) {
  const out = [];
  const specPath = join(root, "..", "STYLES.md");
  const spec = read(specPath);
  const tokensPath = join(root, "tokens.css");
  const tokens = read(tokensPath);
  const themePath = join(root, "themes", "neutral.css");
  const theme = read(themePath);
  const decl = (css, name) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
  const fail = (file, line, rule, message) => out.push(failure(root, file, line, rule, message));
  const lineOf = (text) => spec.slice(0, spec.indexOf(text)).split("\n").length;

  // Colors: one row per token, light and dark. Series rows hold six values each.
  const pair = (name) => decl(theme, name)?.match(/^light-dark\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/)?.slice(1);
  const rows = [...spec.matchAll(/^\| `([\w-]+)`(?: to `series-6`)? \|[^|]*\| ((?:`#[0-9a-f]{6}\s?)+[^|]*) \| ((?:`#[0-9a-f]{6}\s?)+[^|]*) \|$/gim)];
  if (rows.length < 15) fail(specPath, 1, "token-value", `found only ${rows.length} rows in the color table`);
  const seen = new Set();
  for (const [row, name, light, dark] of rows) {
    const hexes = (s) => s.match(/#[0-9a-f]{6}/gi);
    const names = name === "series-1" ? [1, 2, 3, 4, 5, 6].map((i) => `series-${i}`) : [name];
    names.forEach((n, i) => {
      seen.add(n);
      const code = pair(n);
      const want = [hexes(light)[i], hexes(dark)[i]];
      if (!code) fail(themePath, 1, "token-value", `--${n} is in STYLES.md but not one light-dark() in the theme`);
      else if (code[0].toLowerCase() !== want[0].toLowerCase() || code[1].toLowerCase() !== want[1].toLowerCase()) fail(specPath, lineOf(row), "token-value", `--${n}: STYLES.md has ${want.join(", ")}, the theme has ${code.join(", ")}`);
    });
  }
  for (const m of theme.matchAll(/--([\w-]+):/g)) if (!seen.has(m[1])) fail(themePath, 1, "token-value", `--${m[1]} is in the theme but not in STYLES.md`);

  // Type: step, size and line height.
  const steps = [...spec.matchAll(/^\| `type-(\w+)` \| (\d+) \/ ([\d.]+) \|/gm)];
  if (steps.length !== 5) fail(specPath, 1, "token-value", `expected 5 type steps, found ${steps.length}`);
  for (const [row, step, size, lh] of steps) {
    if (px(decl(tokens, `type-${step}`)) !== Number(size)) fail(specPath, lineOf(row), "token-value", `--type-${step}: STYLES.md has ${size}, tokens.css has ${decl(tokens, `type-${step}`)}`);
    if (decl(tokens, `type-${step}-lh`) !== lh) fail(specPath, lineOf(row), "token-value", `--type-${step}-lh: STYLES.md has ${lh}, tokens.css has ${decl(tokens, `type-${step}-lh`)}`);
  }

  // Named values in the running text of Foundations.
  const named = [
    ["space", /`space`, of (\d+)px/],
    ["radius-ctl", /`radius-ctl` (\d+)/],
    ["radius-bubble", /`radius-bubble` (\d+)/],
    ["control-h", /`control-h`, (\d+)px/],
    ["target-min", /`target-min`, (\d+)px/],
    ["rail", /`rail`, (\d+)px/],
    ["duration-fast", /`duration-fast`, (\d+)ms/],
    ["duration-enter", /`duration-enter`, (\d+)ms/],
  ];
  for (const [name, re] of named) {
    const m = spec.match(re);
    if (!m) fail(specPath, 1, "token-value", `--${name} is not stated in STYLES.md`);
    else if (px(decl(tokens, name)) !== Number(m[1])) fail(specPath, lineOf(m[0]), "token-value", `--${name}: STYLES.md has ${m[1]}, tokens.css has ${decl(tokens, name)}`);
  }
  for (const [name, re] of [["opacity-disabled", /`opacity-disabled`, (\d+)%/], ["opacity-faded", /`opacity-faded`, (\d+)%/]]) {
    const m = spec.match(re);
    if (!m || Math.round(Number(decl(tokens, name)) * 100) !== Number(m[1])) fail(specPath, m ? lineOf(m[0]) : 1, "token-value", `--${name}: STYLES.md has ${m?.[1]}%, tokens.css has ${decl(tokens, name)}`);
  }

  // Bare type sizes in Components and Patterns.
  const body = spec.slice(spec.indexOf("## 5. Components"));
  const offset = spec.length - body.length;
  for (const m of body.matchAll(/\((?:mono, )?(?:12|13|14|16|18)(?:px)?, (?:400|600|muted)|\bmono at (?:12|13|14|16|18)\b/g)) {
    fail(specPath, spec.slice(0, offset + m.index).split("\n").length, "bare-type", `"${m[0]}" is a bare type size: name the type token`);
  }
  return out;
}

await cli(import.meta.url, "parity", check);
