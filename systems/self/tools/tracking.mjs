// Letter spacing per type step, from the rule tokens.json states under $extensions → hazylua.self → tracking.
// Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
//   node systems/self/tools/tracking.mjs            lists every tracking-type-<step> that differs from the rule
//   node systems/self/tools/tracking.mjs --write    writes the rule's values into tokens.json
//
// The rule tightens large type and leaves text at reading sizes alone: tracking = min(0, a + b·e^(c·size)), size in
// px, the result in em rounded to thousandths. The check fails when a step's token differs from it.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The letter spacing, in em, the rule gives a type size in px; never positive, and 0 rather than -0. */
export function trackingOf(px, { a, b, c }) {
  const em = Math.round(Math.min(0, a + b * Math.exp(c * px)) * 1000) / 1000;
  return em === 0 ? 0 : em;
}

/** A type step's size in px, from its dimension token. */
const pxOf = (token) => (token?.$value?.unit === "rem" ? token.$value.value * 16 : token?.$value?.value);

/** Each type step in tokens.json with the tracking the rule gives it and the one its token has (undefined if none). */
export function trackingSteps(tokens) {
  const rule = tokens.$extensions?.["hazylua.self"]?.tracking;
  if (!rule) return { rule: null, steps: [] };
  const steps = Object.keys(tokens)
    .filter((n) => n.startsWith("size-type-"))
    .map((n) => {
      const step = n.slice("size-type-".length);
      return { step, px: pxOf(tokens[n]), wanted: trackingOf(pxOf(tokens[n]), rule), has: tokens[`tracking-type-${step}`]?.$value };
    });
  return { rule, steps };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = join(root, "tokens.json");
  const text = readFileSync(file, "utf8");
  const tokens = JSON.parse(text);
  const { rule, steps } = trackingSteps(tokens);
  if (!rule) {
    console.error("tokens.json states no tracking rule under $extensions → hazylua.self → tracking");
    process.exit(1);
  }
  const off = steps.filter((s) => s.has !== s.wanted);
  if (!process.argv.includes("--write")) {
    for (const s of off) console.log(`tracking-type-${s.step} (${s.px}px) is ${s.has ?? "missing"}, the rule gives ${s.wanted}`);
    process.exit(off.length ? 1 : 0);
  }
  // Values change in place, so the file keeps its order and layout; a missing token follows its step's line height.
  let out = text;
  for (const s of off) {
    const name = `tracking-type-${s.step}`;
    if (s.has !== undefined) out = out.replace(new RegExp(`("${name}": \\{[^}]*?"\\$value": )(-?[\\d.]+)`), `$1${s.wanted}`);
    else {
      const after = new RegExp(`(\\n  "line-height-type-${s.step}": \\{[^}]*\\},?)`);
      const entry = `\n  "${name}": {\n    "$type": "number",\n    "$value": ${s.wanted},\n    "$description": "Letter spacing of size-type-${s.step}, in em, from the tracking rule."\n  },`;
      out = out.replace(after, (m) => (m.endsWith(",") ? m + entry : m + "," + entry.slice(0, -1)));
    }
    console.log(`wrote ${name} ${s.wanted}`);
  }
  JSON.parse(out);
  writeFileSync(file, out);
}
