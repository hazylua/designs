// Checks every theme in themes/*.css (files that start with "_" are skipped): all colors present as #rrggbb, contrast pairs,
// --brand-haze (the wordmark's gray), --scrim (in the theme or in tokens.css), and that the two dark blocks are identical.
// Usage: node styles/themes/check.mjs   (exits with code 1 if anything fails)
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const REQUIRED = ["bg", "surface", "surface-2", "border", "border-strong", "text", "text-muted", "accent", "accent-hover",
  "accent-contrast", "success", "warning", "danger", "focus", "brand-haze"];
// --scrim is mode-independent and lives in tokens.css; a theme may override it. Either way it must be a translucent color:
// rgb(r g b / a), rgba(r, g, b, a) or #rrggbbaa, with an alpha strictly between 0 and 1.
const scrimAlpha = (s) => {
  const fn = s.match(/^rgba?\(\s*\d{1,3}(?:\s*,?\s*\d{1,3}){2}\s*(?:\/|,)\s*(\d*\.?\d+)(%?)\s*\)$/i);
  if (fn) return Number(fn[1]) / (fn[2] ? 100 : 1);
  const hex = s.match(/^#[0-9a-f]{6}([0-9a-f]{2})$/i);
  return hex ? parseInt(hex[1], 16) / 255 : NaN;
};
const validScrim = (s) => { const a = scrimAlpha(s ?? ""); return a > 0 && a < 1; };
const tokensRoot = readFileSync(join(dir, "..", "tokens.css"), "utf8").match(/:root\s*\{([^{}]*)\}/)?.[1] ?? "";
const baseScrim = tokensRoot.match(/--scrim:\s*([^;]+);/)?.[1].trim();

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const tint = (color, base, p = 0.12) =>
  "#" + rgb(color).map((c, i) => Math.round(c * p + rgb(base)[i] * (1 - p)).toString(16).padStart(2, "0")).join("");

/** `selector { ... }` blocks that define --bg: one per mode. */
function blocks(css) {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*--bg:[^{}]*)\}/g)) {
    const vars = Object.fromEntries([...m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
    // Classify by the last selector line only, so a comment before the block cannot change its kind.
    const selector = m[1].trim().split("\n").pop().trim();
    const kind = selector.includes('[data-mode="dark"]') ? "dark pinned"
      : selector.includes(':not([data-mode="light"])') ? "dark from the system" : "light";
    out.push({ selector, kind, vars });
  }
  return out;
}

let failed = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith(".css") && !f.startsWith("_"))) {
  const found = blocks(readFileSync(join(dir, file), "utf8"));
  console.log(`\n${file}: ${found.length} block(s)`);
  const kinds = found.map((b) => b.kind).sort().join(", ");
  if (kinds !== "dark from the system, dark pinned, light") {
    console.log(`  FAIL: expected 3 blocks (light, dark from the system, dark pinned), found: ${kinds || "none"}`);
    failed++;
  }
  const system = found.find((b) => b.kind === "dark from the system");
  const pinned = found.find((b) => b.kind === "dark pinned");
  if (system && pinned) {
    const keys = [...new Set([...Object.keys(system.vars), ...Object.keys(pinned.vars)])];
    const diff = keys.filter((k) => system.vars[k]?.toLowerCase() !== pinned.vars[k]?.toLowerCase());
    if (diff.length) {
      console.log(`  FAIL: the two dark blocks differ in: ${diff.map((k) => `--${k}`).join(", ")}`);
      failed++;
    }
  }
  for (const { selector, vars: v } of found) {
    const missing = REQUIRED.filter((k) => !/^#[0-9a-f]{6}$/i.test(v[k] ?? ""));
    if (missing.length) {
      console.log(`  FAIL ${selector}: missing or not #rrggbb: ${missing.join(", ")}`);
      failed++;
      continue;
    }
    const scrim = v.scrim ?? baseScrim;
    if (!validScrim(scrim)) {
      console.log(`  FAIL ${selector}: --scrim missing or not a translucent color (rgb(r g b / a) or #rrggbbaa, 0 < a < 1): ${scrim ?? "none"}`);
      failed++;
    }
    const checks = [];
    const add = (name, fg, bg, min) => checks.push({ name, r: ratio(fg, bg), min });
    for (const base of ["bg", "surface"]) {
      add(`text on ${base}`, v.text, v[base], 4.5);
      add(`text-muted on ${base}`, v["text-muted"], v[base], 4.5);
      add(`accent (link) on ${base}`, v.accent, v[base], 4.5);
      add(`border-strong on ${base}`, v["border-strong"], v[base], 3);
      add(`focus on ${base}`, v.focus, v[base], 3);
      for (const t of ["accent", "success", "warning", "danger"]) add(`${t} in a 12% chip over ${base}`, v[t], tint(v[t], v[base]), 4.5);
      for (const t of ["success", "warning", "danger"]) add(`${t} (text) on ${base}`, v[t], v[base], 4.5);
    }
    add("text-muted on surface-2", v["text-muted"], v["surface-2"], 4.5);
    // The wordmark's "hazy" and "://" sit on the header band (surface or surface-2) and on the page.
    for (const base of ["bg", "surface", "surface-2"]) add(`brand-haze (wordmark) on ${base}`, v["brand-haze"], v[base], 4.5);
    // A band must never blend into the content beside it: the three surface steps and the border stay visibly apart.
    add("surface vs bg (band against content)", v.surface, v.bg, 1.08);
    add("surface-2 vs surface (hover, bubble, header)", v["surface-2"], v.surface, 1.08);
    add("border vs bg", v.border, v.bg, 1.1);
    add("border vs surface", v.border, v.surface, 1.2);
    add("accent-contrast on accent (button)", v["accent-contrast"], v.accent, 4.5);
    add("accent-contrast on accent-hover", v["accent-contrast"], v["accent-hover"], 4.5);
    add("surface on danger (danger button)", v.surface, v.danger, 4.5);
    const bad = checks.filter((c) => c.r < c.min);
    console.log(`  ${bad.length ? "FAIL" : "ok  "} ${selector}  (${checks.length - bad.length}/${checks.length})`);
    for (const c of bad) console.log(`        ${c.name}: ${c.r.toFixed(2)}:1, minimum ${c.min}:1`);
    failed += bad.length;
  }
}
console.log(failed ? `\n${failed} problem(s).` : "\nAll themes passed.");
process.exit(failed ? 1 : 0);
