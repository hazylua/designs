// What a candidate is and how it is tried: reading pairs, applying a candidate to a scratch copy of its system,
// checking it there, and the history of a review session. No server and no page here, so it can be tested alone.
// Plain Node 22.18 or later, no dependencies of its own; a candidate that changes palettes.json needs the palette
// generator's dependencies installed (pnpm install in tools/palette-generator).
//
// A candidate is data, never code: { by, note?, files?, tokens? }.
//   files   whole files of the system, by their path in the system's folder: components/<name>.json, palettes.json, or
//           examples/<name>.interface.json, a whole screen.
//   tokens  value changes, as tools/preview.mjs saves them: { file, token, $value }, to a token that has a value of its
//           own. Colors are not changed here when the system has a palettes.json: they change there.
// A pair is { prompt, system, show?, candidates: { a, b } }; see pair.schema.json.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { repo, resolveSystem, saveChanges } from "../preview.mjs";

export const toolDir = dirname(fileURLToPath(import.meta.url));
export const pairsDir = join(toolDir, "pairs");
export const historyDir = join(toolDir, "history");
export const generatorDir = join(repo, "tools", "palette-generator");
export const systemDir = (system) => join(repo, "systems", system);

export const SIDES = ["a", "b"];
export const VERDICTS = ["a", "b", "reject", "scrap", "retry"];
const PARITY = "parity"; // the check's section comparing what STYLES.md states with the tokens
const FILE_PATH = /^(components\/[a-z0-9-]+\.json|palettes\.json|examples\/[a-z0-9-]+\.interface\.json)$/;
const NAME = /^[a-z0-9-]+$/;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isPrimitive = (v) => v === null || ["string", "number", "boolean"].includes(typeof v);

/* ---------------------------------------------------------------- pairs */

/** What is wrong with a candidate, as sentences; empty when it has the shape pair.schema.json gives. */
export function candidateProblems(c, at) {
  const out = [];
  if (!isObject(c)) return [`${at} is not an object`];
  for (const k of Object.keys(c)) if (!["by", "note", "files", "tokens"].includes(k)) out.push(`${at} has an unknown field ${k}`);
  if (typeof c.by !== "string" || !c.by) out.push(`${at}.by must say who made it: "hand" or a model's name`);
  if (c.note !== undefined && typeof c.note !== "string") out.push(`${at}.note must be text`);
  if (c.files === undefined && c.tokens === undefined) out.push(`${at} changes nothing: give files, tokens or both`);
  if (c.files !== undefined) {
    if (!isObject(c.files)) out.push(`${at}.files must be an object`);
    else
      for (const [path, content] of Object.entries(c.files)) {
        if (!FILE_PATH.test(path)) out.push(`${at}.files: ${path} is not a file a candidate can change (components/<name>.json, palettes.json or examples/<name>.interface.json)`);
        if (!isObject(content)) out.push(`${at}.files: ${path} must be the whole file, as an object`);
      }
  }
  if (c.tokens !== undefined) {
    if (!Array.isArray(c.tokens)) out.push(`${at}.tokens must be a list`);
    else
      c.tokens.forEach((t, i) => {
        if (!isObject(t) || typeof t.file !== "string" || typeof t.token !== "string" || !("$value" in t) || Object.keys(t).length !== 3) out.push(`${at}.tokens[${i}] must be { file, token, $value }`);
      });
  }
  return out;
}

/** What is wrong with a pair; empty when it has the shape pair.schema.json gives. */
export function pairProblems(pair) {
  if (!isObject(pair)) return ["the pair is not an object"];
  const out = [];
  for (const k of Object.keys(pair)) if (!["$schema", "prompt", "system", "show", "candidates"].includes(k)) out.push(`unknown field ${k}`);
  if (typeof pair.prompt !== "string" || !pair.prompt.trim()) out.push("prompt must say what to produce");
  if (typeof pair.system !== "string" || !NAME.test(pair.system)) out.push("system must name a folder in systems/");
  else if (!existsSync(join(systemDir(pair.system), "tools", "check.mjs"))) out.push(`systems/${pair.system} has no tools/check.mjs`);
  if (pair.show !== undefined && !(Array.isArray(pair.show) && pair.show.every((s) => typeof s === "string" && NAME.test(s)))) out.push("show must list component names");
  if (!isObject(pair.candidates) || Object.keys(pair.candidates).sort().join() !== "a,b") out.push("candidates must hold exactly a and b");
  else for (const side of SIDES) out.push(...candidateProblems(pair.candidates[side], `candidates.${side}`));
  return out;
}

/** The pair files in pairs/, by name. */
export const pairNames = () => (existsSync(pairsDir) ? readdirSync(pairsDir).filter((f) => /^[\w-]+\.json$/.test(f)).sort() : []);

/** A pair file from pairs/, checked for shape. Throws with every problem. */
export function readPair(name) {
  if (!/^[\w-]+\.json$/.test(String(name))) throw new Error(`${name} is not a pair file name`);
  const file = join(pairsDir, name);
  if (!existsSync(file)) throw new Error(`pairs/${name} does not exist`);
  let pair;
  try {
    pair = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`pairs/${name} is not JSON: ${e.message}`);
  }
  const problems = pairProblems(pair);
  if (problems.length) throw new Error(`pairs/${name}: ${problems.join("; ")}`);
  return pair;
}

/* ---------------------------------------------------------------- JSON Pointer (RFC 6901) */

const unescape = (s) => s.replace(/~1/g, "/").replace(/~0/g, "~");
export const escapeToken = (s) => String(s).replace(/~/g, "~0").replace(/\//g, "~1");
export const pointerOf = (keys) => keys.map((k) => "/" + escapeToken(k)).join("");
const keysOf = (pointer) => {
  if (typeof pointer !== "string" || !pointer.startsWith("/")) throw new Error(`${pointer} is not a JSON Pointer`);
  return pointer.slice(1).split("/").map(unescape);
};
/** The value at a pointer, or undefined. */
export function getAt(doc, pointer) {
  let v = doc;
  for (const k of keysOf(pointer)) {
    if (v === null || typeof v !== "object" || !Object.hasOwn(v, k)) return undefined;
    v = v[k];
  }
  return v;
}
/** Sets an existing value at a pointer, in place. */
function setAt(doc, pointer, value) {
  const keys = keysOf(pointer);
  const last = keys.pop();
  let v = doc;
  for (const k of keys) v = v[k];
  v[last] = value;
}

/* ---------------------------------------------------------------- tweaks and kept state */

/**
 * A tweak changes one value the candidate already holds, to a value of the same kind: { candidate, path, from, to },
 * where path is a JSON Pointer into the candidate. A round keeps one tweak per value: its first `from` and its
 * latest `to`; a value put back to where it was has none.
 */
export function upsertTweak(round, side, path, to) {
  const original = getAt(round.candidates[side], path);
  if (!isPrimitive(original) || original === undefined) throw new Error(`${path} is not a value of candidate ${side}`);
  if (!isPrimitive(to) || (original === null ? false : typeof to !== typeof original)) throw new Error(`${path} takes a ${original === null ? "null" : typeof original}`);
  if (typeof to === "number" && !Number.isFinite(to)) throw new Error(`${path} takes a finite number`);
  round.tweaks = (round.tweaks ?? []).filter((t) => !(t.candidate === side && t.path === path));
  if (to !== original) round.tweaks.push({ candidate: side, path, from: original, to });
}

/** A candidate with its round's tweaks applied. */
export function tweaked(round, side) {
  const c = structuredClone(round.candidates[side]);
  for (const t of round.tweaks ?? []) if (t.candidate === side) setAt(c, t.path, t.to);
  return c;
}

/** Changes in order, later ones over earlier ones: a file replaces the file, a token change replaces that token's. */
export function merge(...changes) {
  const files = {};
  const tokens = new Map();
  for (const c of changes) {
    Object.assign(files, structuredClone(c?.files ?? {}));
    for (const t of c?.tokens ?? []) tokens.set(`${t.file}#${t.token}`, structuredClone(t));
  }
  return { files, tokens: [...tokens.values()] };
}

/** What the session keeps so far: every picked candidate, with its tweaks, in the order of its round. */
export const keptState = (history) => merge(...history.rounds.filter((r) => r.verdict === "a" || r.verdict === "b").map((r) => tweaked(r, r.verdict)));
export const isEmpty = (changes) => !Object.keys(changes.files).length && !changes.tokens.length;

/* ---------------------------------------------------------------- the values a panel shows */

const HIDDEN = new Set(["$schema", "$description", "description"]);
/** Every value a candidate sets that differs from `base` (a function from a file's path to its JSON, or undefined),
 *  as { path, value }: a whole new file shows all its values; descriptions are words, not values, and are left out. */
export function panelValues(candidate, base) {
  const out = [];
  const walk = (v, keys, against) => {
    if (HIDDEN.has(keys.at(-1))) return;
    if (isPrimitive(v)) {
      if (against === undefined || JSON.stringify(v) !== JSON.stringify(against)) out.push({ path: pointerOf(keys), value: v });
      return;
    }
    for (const [k, x] of Object.entries(v)) walk(x, [...keys, k], against === undefined || against === null || typeof against !== "object" ? undefined : against[k]);
  };
  for (const [path, content] of Object.entries(candidate.files ?? {})) walk(content, ["files", path], base(path));
  (candidate.tokens ?? []).forEach((t, i) => walk(t.$value, ["tokens", String(i), "$value"], undefined));
  return out;
}

/* ---------------------------------------------------------------- trying changes */

/**
 * A scratch copy of a system with changes applied, its resolved interfaces written again where it has a resolver, and
 * checked by the system's own check. Returns { dir, data, problems,
 * release }: `data` is what `check.mjs --json` printed, `problems` every failure, including the palette generator's,
 * except those of the parity section. Parity failures are in `release`: a changed value that STYLES.md still states
 * the old way is the release work of keeping it, not a fault of the candidate, and a candidate cannot change prose.
 * Committing a kept session runs the whole check, parity included. The caller removes `dir` with `discard`. With
 * `into`, the changes are written into that folder instead (a kept session).
 */
export function tryChanges(system, changes, { into = null } = {}) {
  const source = systemDir(system);
  const dir = into ?? join(mkdtempSync(join(tmpdir(), "design-review-")), system);
  // A plain copy, no links: Windows refuses symlinks without admin rights or Developer Mode.
  if (!into) cpSync(source, dir, { recursive: true });
  const problems = [];
  const hasPalettes = existsSync(join(dir, "palettes.json"));
  for (const [path, content] of Object.entries(changes.files ?? {})) writeJson(join(dir, path), content);
  if (changes.files?.["palettes.json"]) problems.push(...regenerate(dir));
  if (changes.tokens?.length) {
    const current = resolveSystem(dir);
    const types = new Map(current.combinations.flatMap((c) => Object.entries(c.tokens).map(([n, tk]) => [`${tk.file}#${n}`, tk.type])));
    const colors = changes.tokens.filter((t) => types.get(`${t.file}#${t.token}`) === "color");
    if (hasPalettes && colors.length) problems.push(`${colors.map((t) => t.token).join(", ")}: colors come from palettes.json, change the palette or tone there`);
    else
      try {
        saveChanges(dir, { version: current.version, changes: changes.tokens });
      } catch (e) {
        problems.push(e.message);
      }
  }
  // Resolved interfaces follow the definitions, as the color tokens follow palettes.json: write them again, and the
  // check then reports only what the change breaks (an item off its ground, a color under its minimum).
  if (existsSync(join(dir, "tools", "resolve.mjs"))) spawnSync(process.execPath, [join(dir, "tools", "resolve.mjs"), "--write"], { encoding: "utf8" });
  // The manifest names every component's axes and states, so a changed component file changes it too.
  if (existsSync(join(dir, "tools", "manifest.mjs"))) spawnSync(process.execPath, [join(dir, "tools", "manifest.mjs"), "--write"], { encoding: "utf8" });
  const data = resolveSystem(dir);
  const fails = (keep) => data.results.filter((r) => keep(r.name)).flatMap((r) => r.fails.map((f) => `${r.name}: ${f}`));
  problems.push(...fails((name) => name !== PARITY));
  return { dir, data, problems, release: fails((name) => name === PARITY) };
}

/* ---------------------------------------------------------------- writing a file as its author laid it out */

/** Where each value without parts sits in a JSON text, by JSON Pointer: [start, end). The text must be valid JSON. */
export function valueSpans(text) {
  const spans = new Map();
  let i = 0;
  const space = () => {
    while (i < text.length && " \t\n\r".includes(text[i])) i++;
  };
  const string = () => {
    const start = i++;
    while (text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
    i++;
    return JSON.parse(text.slice(start, i));
  };
  const value = (at) => {
    space();
    const open = text[i];
    if (open === "{" || open === "[") {
      i++;
      space();
      if (text[i] === (open === "{" ? "}" : "]")) return void i++;
      for (let n = 0; ; n++) {
        space();
        let key = String(n);
        if (open === "{") {
          key = string();
          space();
          i++; // the colon
        }
        value(`${at}/${escapeToken(key)}`);
        space();
        if (text[i++] !== ",") return;
      }
    }
    const start = i;
    if (open === '"') string();
    else while (i < text.length && !" \t\n\r,]}".includes(text[i])) i++;
    spans.set(at, [start, i]);
  };
  value("");
  return spans;
}

/** A value with every value without parts made null: two values with the same shape differ only in those. */
const shapeOf = (v) => (isPrimitive(v) ? null : Array.isArray(v) ? v.map(shapeOf) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shapeOf(x)])));

/**
 * The JSON text for `next`, laid out as `text` is where it can be: when the two have the same shape (the same keys in
 * the same order, the same lengths), only the values that differ are replaced in the text, so a hand-formatted file
 * keeps its lines. Otherwise, standard JSON with two spaces.
 */
export function relayout(text, next) {
  let before;
  try {
    before = JSON.parse(text);
  } catch {
    before = undefined;
  }
  if (before === undefined || JSON.stringify(shapeOf(before)) !== JSON.stringify(shapeOf(next))) return JSON.stringify(next, null, 2) + "\n";
  let out = text;
  const edits = [...valueSpans(text)].filter(([at]) => JSON.stringify(getAt(before, at || "/")) !== JSON.stringify(at ? getAt(next, at) : next));
  for (const [at, [start, end]] of edits.sort((x, y) => y[1][0] - x[1][0])) out = out.slice(0, start) + JSON.stringify(at ? getAt(next, at) : next) + out.slice(end);
  return out;
}
const writeJson = (file, content) => writeFileSync(file, existsSync(file) ? relayout(readFileSync(file, "utf8"), content) : JSON.stringify(content, null, 2) + "\n");

/** Removes a scratch copy made by tryChanges. */
export const discard = (dir) => rmSync(dirname(dir), { recursive: true, force: true });

/** The token files of a system written again from its palettes.json, by the palette generator. */
function regenerate(dir) {
  if (!existsSync(join(generatorDir, "node_modules"))) return ["palettes.json changed, but the palette generator's dependencies are not installed: run pnpm install in tools/palette-generator"];
  const run = spawnSync(process.execPath, ["cli.ts", "--tokens", dir], { cwd: generatorDir, encoding: "utf8" });
  if (run.error) return [`palette generator: ${run.error.message}`];
  if (run.status === 0) return [];
  const said = (run.stderr || run.stdout).trim().split("\n").filter(Boolean);
  return said.length ? said.map((l) => `palette generator: ${l}`) : [`palette generator exited with ${run.status}`];
}

/** What changed between two resolutions of a system: tokens with a new value in any combination, and components
 *  whose data changed. Tokens that only other tokens follow (primitives) are left out: the tokens that follow them are
 *  what a reader sees. */
export function differences(before, after) {
  const followed = new Set(after.combinations.flatMap((c) => Object.values(c.tokens).map((tk) => tk.alias).filter(Boolean)));
  const tokens = new Set();
  after.combinations.forEach((c, i) => {
    const old = before.combinations[i]?.tokens ?? {};
    for (const [name, tk] of Object.entries(c.tokens)) if (JSON.stringify(tk.value) !== JSON.stringify(old[name]?.value)) tokens.add(name);
  });
  const types = after.combinations[0]?.tokens ?? {};
  const oldComponents = new Map((before.components ?? []).map((c) => [c.name, JSON.stringify(c.data)]));
  const components = (after.components ?? []).filter((c) => oldComponents.get(c.name) !== JSON.stringify(c.data)).map((c) => c.name);
  return { tokens: [...tokens].filter((n) => !followed.has(n)), components, colors: [...tokens].some((n) => types[n]?.type === "color") };
}

/** The interfaces a candidate gives whole, by name: a screen candidate is drawn as its resolved interface. */
export const screensOf = (changes) => Object.keys(changes.files ?? {}).map((p) => p.match(/^examples\/([a-z0-9-]+)\.interface\.json$/)?.[1]).filter(Boolean);

/** What a candidate's page draws: the tokens it changes, the components it changes or that use a changed token,
 *  the components its pair names, and the contrast pairs when a color changed. */
export function focusOf(diff, after, show = []) {
  const uses = (c) => diff.tokens.some((n) => JSON.stringify(c.cells).includes(`{${n}}`));
  const components = new Set([...diff.components, ...(after.components ?? []).filter(uses).map((c) => c.name), ...show]);
  return { tokens: diff.tokens, components: [...components], contrast: diff.colors };
}

/* ---------------------------------------------------------------- history */

/** A new session's history, from its first pair. */
export function newHistory(pair, version, now = new Date()) {
  return { $schema: "../history.schema.json", prompt: pair.prompt, system: pair.system, version, startedAt: now.toISOString(), rounds: [], outcome: null };
}

/** A round opened from a pair: its candidates as written, no verdict yet. */
export function openRound(pairName, pair, now = new Date()) {
  return { pair: pairName, prompt: pair.prompt, show: pair.show ?? [], candidates: structuredClone(pair.candidates), checks: {}, verdict: null, reason: null, tweaks: [], openedAt: now.toISOString(), at: null };
}

/** Closes the open round. A rejection needs a reason; a pick needs a candidate that passed the check. */
export function decide(round, verdict, reason, now = new Date()) {
  if (!round || round.verdict) throw new Error("no open round");
  if (!VERDICTS.includes(verdict)) throw new Error(`a verdict is one of ${VERDICTS.join(", ")}`);
  const why = typeof reason === "string" ? reason.trim() : "";
  if (verdict === "reject" && !why) throw new Error("say why both are rejected");
  if ((verdict === "a" || verdict === "b") && !round.checks[verdict]?.passed) throw new Error(`candidate ${verdict} does not pass the check`);
  Object.assign(round, { verdict, reason: why || null, at: now.toISOString() });
}

/** A file name for a new session: its date and the prompt's first words, unique in history/. */
export function sessionId(prompt, now = new Date(), exists = (id) => existsSync(join(historyDir, `${id}.json`))) {
  const slug = prompt.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().split(/[\s_-]+/).slice(0, 6).join("-") || "session";
  const base = `${now.toISOString().slice(0, 10)}-${slug}`;
  let id = base;
  for (let n = 2; exists(id); n++) id = `${base}-${n}`;
  return id;
}

export const historyFile = (id) => {
  if (!/^[\w-]+$/.test(String(id))) throw new Error(`${id} is not a session`);
  return join(historyDir, `${id}.json`);
};
export const readHistory = (id) => JSON.parse(readFileSync(historyFile(id), "utf8"));
export const writeHistory = (id, history) => writeFileSync(historyFile(id), JSON.stringify(history, null, 2) + "\n");
