// Checks every theme in themes/*.css (files that start with "_" are skipped): all colors present as #rrggbb, contrast pairs,
// --brand-haze (the wordmark's gray), --scrim (in the theme or in tokens.css), that the two dark blocks are identical, the 12% row
// tint, and the chart series: 3:1 on the surfaces and neighbors apart under simulated protanopia and deuteranopia. A theme without
// series gets a warning (charts fall back to the accent); a theme with them must pass. An optional [data-band] block must equal dark.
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

// Chart series. OKLab distance x100, with the Machado, Oliveira and Fernandes (2009) color-blindness simulation at severity 1.0.
const SERIES = ["series-1", "series-2", "series-3", "series-4", "series-5", "series-6"];
const CVD_FLOOR = 6; // below this neighbors collapse for color-blind readers (6-8 needs labels, which Chart draws and its table repeats)
const CVD_TARGET = 8;
const NORMAL_FLOOR = 15; // full-color readers must tell neighbors apart too
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const linear = (h) => rgb(h).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const oklab = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const simulate = (h, kind) => {
  const c = linear(h);
  if (!kind) return c;
  return CVD[kind].map((row) => Math.max(0, Math.min(1, row[0] * c[0] + row[1] * c[1] + row[2] * c[2])));
};
const distance = (a, b, kind) => {
  const [x, y] = [oklab(simulate(a, kind)), oklab(simulate(b, kind))];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

/** `selector { ... }` blocks that define --bg: one per mode, plus the optional dark band. */
function blocks(css) {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*--bg:[^{}]*)\}/g)) {
    const vars = Object.fromEntries([...m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
    // Classify by the last selector line only, so a comment before the block cannot change its kind.
    const selector = m[1].trim().split("\n").pop().trim();
    const kind = selector.includes("[data-band") ? "dark band" : selector.includes('[data-mode="dark"]') ? "dark pinned"
      : selector.includes(':not([data-mode="light"])') ? "dark from the system" : "light";
    out.push({ selector, kind, vars });
  }
  return out;
}

let failed = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith(".css") && !f.startsWith("_"))) {
  const found = blocks(readFileSync(join(dir, file), "utf8"));
  console.log(`\n${file}: ${found.length} block(s)`);
  const kinds = found.filter((b) => b.kind !== "dark band").map((b) => b.kind).sort().join(", ");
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
  const band = found.find((b) => b.kind === "dark band");
  if (band && pinned) {
    const keys = [...new Set([...Object.keys(band.vars), ...Object.keys(pinned.vars)])];
    const diff = keys.filter((k) => band.vars[k]?.toLowerCase() !== pinned.vars[k]?.toLowerCase());
    if (diff.length) {
      console.log(`  FAIL: the dark band block differs from the dark blocks in: ${diff.map((k) => `--${k}`).join(", ")}`);
      failed++;
    }
  }
  for (const { selector, kind, vars: v } of found) {
    if (kind === "dark band") continue; // the same values as the dark blocks, checked there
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
    // A table row that carries a verdict is tinted with its tone at 12%: text, muted text and tone-colored values stay readable on it.
    // A chip on that row sits on --surface instead of a second tint (a tint on a tint drops under 4.5:1), which the pairs above cover.
    for (const t of ["accent", "success", "warning", "danger"]) {
      const row = tint(v[t], v.surface);
      add(`text on a ${t} row`, v.text, row, 4.5);
      add(`text-muted on a ${t} row`, v["text-muted"], row, 4.5);
      add(`${t} (text) on a ${t} row`, v[t], row, 4.5);
    }
    const series = SERIES.filter((k) => /^#[0-9a-f]{6}$/i.test(v[k] ?? ""));
    if (series.length === 0) console.log(`  WARN ${selector}: no --series-* colors; charts fall back to --accent`);
    else if (series.length < SERIES.length) {
      console.log(`  FAIL ${selector}: missing or not #rrggbb: ${SERIES.filter((k) => !series.includes(k)).join(", ")}`);
      failed++;
    } else {
      for (const k of series) for (const base of ["bg", "surface"]) add(`${k} (mark) on ${base}`, v[k], v[base], 3);
      for (let i = 0; i + 1 < series.length; i++) {
        const [a, b] = [v[series[i]], v[series[i + 1]]];
        const pair = `${series[i]} and ${series[i + 1]}`;
        const cvd = Math.min(distance(a, b, "protan"), distance(a, b, "deutan"));
        const normal = distance(a, b);
        if (cvd < CVD_FLOOR) { console.log(`  FAIL ${selector}: ${pair} collapse for color-blind readers (${cvd.toFixed(1)}, minimum ${CVD_FLOOR})`); failed++; }
        else if (cvd < CVD_TARGET) console.log(`  WARN ${selector}: ${pair} are close for color-blind readers (${cvd.toFixed(1)}, target ${CVD_TARGET})`);
        if (normal < NORMAL_FLOOR) { console.log(`  FAIL ${selector}: ${pair} are too close (${normal.toFixed(1)}, minimum ${NORMAL_FLOOR})`); failed++; }
      }
    }
    const bad = checks.filter((c) => c.r < c.min);
    console.log(`  ${bad.length ? "FAIL" : "ok  "} ${selector}  (${checks.length - bad.length}/${checks.length})`);
    for (const c of bad) console.log(`        ${c.name}: ${c.r.toFixed(2)}:1, minimum ${c.min}:1`);
    failed += bad.length;
  }
}
console.log(failed ? `\n${failed} problem(s).` : "\nAll themes passed.");
process.exit(failed ? 1 : 0);
