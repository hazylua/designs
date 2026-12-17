// The values STYLES.md states in words and tables (the color table, the type table, the named sizes, durations and
// opacities, and the card radius per density), found where they are written. Tooling, not part of the definition:
// plain Node 20 or later, no dependencies.
//
// The check's parity section compares each statement with the tokens; `--write` writes the tokens' values into
// STYLES.md in place of the stated ones, so a changed value takes its prose with it and nothing else moves.
//
//   node systems/self/tools/stated-values.mjs            lists every stated value that differs from the tokens
//   node systems/self/tools/stated-values.mjs --write    writes the tokens' values into STYLES.md
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SERIES = [1, 2, 3, 4, 5, 6].map((i) => `color-series-${i}`);
const COLOR_ROW = /^\| `([\w-]+)`(?: to `color-series-6`)? \|[^|]*\| ((?:`#[0-9a-f]{6}\s?)+[^|]*) \| ((?:`#[0-9a-f]{6}\s?)+[^|]*) \|/dgim;
const TYPE_STEP = /^\| `size-type-(\w+)` \| (\d+) \/ ([\d.]+) \|/dgm;
const LUA = /Deep purple `(#[0-9a-f]{6})`/di;
const CARDS = /Compact: [^.]*?(\d+)px cards\. Roomy: [^.]*?(\d+)px cards/d;
/** Each named value STYLES.md states once in its prose, and how it writes it. */
const NAMED = [
  ["size-space", /`size-space`, of (\d+)px/d, "px"],
  ["size-space-block", /`size-space-block`, (\d+)px/d, "px"],
  ["size-space-section", /`size-space-section`, (\d+)px/d, "px"],
  ["size-space-group", /`size-space-group`, (\d+)px/d, "px"],
  ["size-radius-ctl", /`size-radius-ctl` (\d+)/d, "px"],
  ["size-radius-bubble", /`size-radius-bubble` (\d+)/d, "px"],
  ["size-control-h", /`size-control-h`, (\d+)px/d, "px"],
  ["size-control-h-sm", /`size-control-h-sm`, (\d+)px/d, "px"],
  ["size-target-min", /`size-target-min`, (\d+)px/d, "px"],
  ["size-rail", /`size-rail`, (\d+)px/d, "px"],
  ["duration-fast", /`duration-fast`, (\d+)ms/d, "ms"],
  ["duration-enter", /`duration-enter`, (\d+)ms/d, "ms"],
  ["opacity-disabled", /`opacity-disabled`, (\d+)%/d, "percent"],
  ["opacity-faded", /`opacity-faded`, (\d+)%/d, "percent"],
  ["tracking-type-display", /`tracking-type-display`, (-?[\d.]+)em/d, "number"],
];

/**
 * Every value STYLES.md states: the token, the context it is stated for (`light`, `dark` or `roomy`; light compact
 * is the default), how it is written (`hex`, `px`, `ms`, `percent`, `number`), the text as written and where it is
 * (`start`, `end`, offsets into `spec`). `missing` names each statement the text no longer has, for the check to
 * report: a writer cannot place a value it cannot find.
 */
export function statements(spec) {
  const found = [];
  const missing = [];
  const at = (token, context, kind, m, group) => {
    const [start, end] = m.indices[group];
    found.push({ token, context, kind, stated: m[group], start, end });
  };
  const rows = [...spec.matchAll(COLOR_ROW)];
  for (const m of rows) {
    const names = m[1] === "color-series-1" ? SERIES : [m[1]];
    for (const [group, context] of [[2, "light"], [3, "dark"]]) {
      const offset = m.indices[group][0];
      const hexes = [...m[group].matchAll(/#[0-9a-f]{6}/gi)];
      names.forEach((token, i) => {
        if (hexes[i]) found.push({ token, context, kind: "hex", stated: hexes[i][0], start: offset + hexes[i].index, end: offset + hexes[i].index + 7 });
      });
    }
  }
  const lua = spec.match(LUA);
  if (lua) at("color-brand-lua-fallback", "light", "hex", lua, 1);
  else missing.push("the wordmark's fallback purple");
  const steps = [...spec.matchAll(TYPE_STEP)];
  for (const m of steps) {
    at(`size-type-${m[1]}`, "light", "px", m, 2);
    at(`line-height-type-${m[1]}`, "light", "number", m, 3);
  }
  for (const [token, re, kind] of NAMED) {
    const m = spec.match(re);
    if (m) at(token, "light", kind, m, 1);
    else missing.push(token);
  }
  const cards = spec.match(CARDS);
  if (cards) {
    at("size-radius-card", "light", "px", cards, 1);
    at("size-radius-card", "roomy", "px", cards, 2);
  } else missing.push("the card radius per density");
  return { found, missing, colorRows: rows.length, typeSteps: steps.length };
}

const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
const round = (n) => String(Math.round(n * 1000) / 1000);

/** A resolved token value written the way STYLES.md writes `kind`; null when the token has no such value. */
export function asStated(value, kind) {
  if (value === undefined || value === null) return null;
  if (kind === "hex") return value.alpha === undefined && Array.isArray(value.components) ? "#" + value.components.map(hex2).join("") : null;
  if (kind === "px") return typeof value.value === "number" ? round(value.unit === "rem" ? value.value * 16 : value.value) : null;
  if (kind === "ms") return typeof value.value === "number" ? round(value.value) : null;
  if (kind === "percent") return typeof value === "number" ? String(Math.round(value * 100)) : null;
  return typeof value === "number" ? round(value) : null;
}

/** Whether a statement says what the token holds: hex case and a number's spelling (`1.50`) do not matter. */
export const agrees = (statement, wanted) =>
  wanted !== null && (statement.kind === "hex" ? statement.stated.toLowerCase() === wanted : Number(statement.stated) === Number(wanted));

/** The token sets of each context a statement names, from the resolved combinations. */
export function contexts(sets) {
  const find = (want) => sets.find((s) => Object.entries(want).every(([k, v]) => s.combo[k] === v))?.tokens;
  return { light: find({ mode: "light", density: "compact" }) ?? sets[0]?.tokens, dark: find({ mode: "dark" }), roomy: find({ density: "roomy" }) };
}

/** Each statement that differs from the tokens, with the value the tokens hold. */
export const differing = (spec, sets) => {
  const byContext = contexts(sets);
  return statements(spec).found.flatMap((s) => {
    const wanted = asStated(byContext[s.context]?.[s.token], s.kind);
    return agrees(s, wanted) ? [] : [{ ...s, wanted }];
  });
};

/** STYLES.md with every differing value written as the tokens hold it; a value the tokens lack is left as it is. */
export function withTokenValues(spec, sets) {
  const changes = differing(spec, sets).filter((d) => d.wanted !== null).sort((x, y) => y.start - x.start);
  let out = spec;
  for (const d of changes) out = out.slice(0, d.start) + d.wanted + out.slice(d.end);
  return { text: out, changed: changes.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // The tokens as the check resolves them. Its --json prints them even while the check fails, as parity does until
  // this writes STYLES.md; the check imports this module, so it runs as its own process.
  const tools = dirname(fileURLToPath(import.meta.url));
  const run = spawnSync(process.execPath, [join(tools, "check.mjs"), "--json"], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (!run.stdout) throw new Error(`check.mjs --json printed nothing: ${run.stderr}`);
  const sets = JSON.parse(run.stdout).combinations.map(({ combo, tokens }) => ({ combo, tokens: Object.fromEntries(Object.entries(tokens).map(([n, t]) => [n, t.value])) }));
  const file = join(tools, "..", "STYLES.md");
  const spec = readFileSync(file, "utf8");
  if (process.argv.includes("--write")) {
    const { text, changed } = withTokenValues(spec, sets);
    if (changed) writeFileSync(file, text);
    console.log(changed ? `wrote ${changed} value(s) into STYLES.md` : "STYLES.md states the tokens' values");
  } else {
    const off = differing(spec, sets);
    for (const d of off) console.log(`${d.token} (${d.context}): STYLES.md says ${d.stated}, the tokens have ${d.wanted ?? "nothing"}`);
    process.exitCode = off.length ? 1 : 0;
  }
}
