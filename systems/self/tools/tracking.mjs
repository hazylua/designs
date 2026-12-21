import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function trackingOf(px, { a, b, c }) {
  const em = Math.round(Math.min(0, a + b * Math.exp(c * px)) * 1000) / 1000;
  return em === 0 ? 0 : em;
}

const pxOf = (token) => (token?.$value?.unit === "rem" ? token.$value.value * 16 : token?.$value?.value);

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
