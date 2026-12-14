// The design systems' own tools, run from here: each system's check, resolver, manifest and query module, the
// repository's preview (tools/preview.mjs) and HTML adapter (tools/adapters/html.mjs). They are plain Node modules
// in the repository, outside this app, so they are loaded from their files at run time and not bundled: they find
// the repository from where they are.
import { execFile, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Changes, TokenChange } from "../candidates/index.ts";
import { relayout } from "../shared/json-layout.ts";
import { repoDir } from "../shared/repo.ts";
import { err, ok, type Result } from "../shared/result.ts";
import type { Focus, QueryOperation, Resolution, Trial } from "./types.ts";

type Preview = {
  resolveSystem(dir: string): Resolution;
  render(dir: string, options: { focus: Focus; data: Resolution; examplesFrom: string }): Promise<{ html: string }>;
  saveChanges(dir: string, body: { version: string; changes: TokenChange[] }): number;
  writeImplementations(dir: string): void;
  S: { css(type: string, value: unknown): string };
};
type Adapter = { resolvedToHtml(spec: unknown, systemDir: string): { html: string; skipped: string[] } };

const load = async <T>(path: string): Promise<T> => (await import(/* @vite-ignore */ pathToFileURL(join(repoDir, path)).href)) as T;
const preview = await load<Preview>("tools/preview.mjs");
const adapter = await load<Adapter>("tools/adapters/html.mjs");

const generatorDir = join(repoDir, "tools", "palette-generator");
const PARITY = "parity"; // the check's section comparing what STYLES.md states with the tokens

export const systemDir = (system: string): string => join(repoDir, "systems", system);

/** The systems this tool can work with: folders in systems/ that have their own check. */
export const systemNames = (): string[] =>
  readdirSync(join(repoDir, "systems"))
    .filter((d) => existsSync(join(systemDir(d), "tools", "check.mjs")))
    .toSorted();

export const resolveSystem = (dir: string): Resolution => preview.resolveSystem(dir);
export const tokenCss = (type: string, value: unknown): string => preview.S.css(type, value);

/* ---------------------------------------------------------------- the system's files in git */

const git = (args: string[], input?: string): Result<string, string> => {
  const run = spawnSync("git", args, { cwd: repoDir, encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024 });
  if (run.error) return err(run.error.message);
  return run.status === 0 ? ok(run.stdout) : err((run.stderr || run.stdout).trim() || `git ${args[0]} failed`);
};
const systemPath = (system: string): string => `systems/${system}`;

/** The system's files that differ from the last commit, new files included, as paths from the repository's root. */
export function systemChanges(system: string): string[] {
  const listed = git(["status", "--porcelain=v1", "-z", "--untracked-files=all", "--", systemPath(system)]);
  if (!listed.ok) return [];
  const entries = listed.value.split("\0");
  const files: string[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (!entry) continue;
    files.push(entry.slice(3));
    if (/^[RC]/.test(entry)) i++; // a rename or copy also names its source
  }
  return files.toSorted();
}

/** Puts the system's files back as the last commit has them, removing new files. Only for changes this tool wrote
 *  on a system that had none of its own: every write refuses a system with uncommitted changes first. */
export function restoreSystem(system: string): void {
  git(["checkout", "HEAD", "--", systemPath(system)]);
  git(["clean", "-fq", "--", systemPath(system)]);
}

/** What the system's check reports on its own folder now. */
export const systemProblems = (system: string): string[] => resolveSystem(systemDir(system)).results.flatMap((r) => r.fails.map((f) => `${r.name}: ${f}`));

/** Commits every change in the system's folder, new files included, while the check passes. Runs git's hooks and
 *  never pushes. */
export function commitSystem(system: string, message: string): Result<{ commit: string; branch: string }, string> {
  if (!systemChanges(system).length) return err("nothing to commit");
  const problems = systemProblems(system);
  if (problems.length) return err(`the check reports ${problems.length} problem(s): ${problems.slice(0, 3).join("; ")}`);
  const added = git(["add", "-A", "--", systemPath(system)]);
  if (!added.ok) return added;
  const committed = git(["commit", "--cleanup=strip", "-F", "-", "--", systemPath(system)], message.trim() + "\n");
  if (!committed.ok) return committed;
  const commit = git(["rev-parse", "--short", "HEAD"]);
  const branch = git(["branch", "--show-current"]);
  return commit.ok && branch.ok ? ok({ commit: commit.value.trim(), branch: branch.value.trim() }) : err("committed, but git could not name the commit");
}

/** The current commit, to tell a system's state apart from an earlier one with the same version. */
export const headCommit = (): string => {
  const head = git(["rev-parse", "HEAD"]);
  return head.ok ? head.value.trim() : "";
};

/** Whether the system has a release tool, tools/release.mjs, which writes a version and its CHANGELOG entry. */
export const canRelease = (system: string): boolean => existsSync(join(systemDir(system), "tools", "release.mjs"));

/** Writes a release with the system's own tool: the new version everywhere and `entry` in its CHANGELOG. */
export function writeRelease(system: string, version: string, entry: string): Result<true, string> {
  const run = spawnSync(process.execPath, [join(systemDir(system), "tools", "release.mjs"), version], { encoding: "utf8", input: entry });
  if (run.error) return err(run.error.message);
  if (run.status === 0) return ok(true);
  const said = (run.stderr || run.stdout)
    .trim()
    .split("\n")
    .filter((l) => /FAIL|Error/.test(l));
  return err(said.slice(0, 5).join("\n") || `release.mjs exited with ${run.status}`);
}

/** The preview's still drawing of a copy of a system, cut down to `focus`. */
export const drawFocus = async (dir: string, system: string, focus: Focus, data: Resolution): Promise<string> =>
  (await preview.render(dir, { focus, data, examplesFrom: systemDir(system) })).html;

/** An interface of a system (a copy's, after tryChanges wrote its resolved file), drawn by the HTML adapter. */
export const drawScreen = (dir: string, name: string): string =>
  adapter.resolvedToHtml(JSON.parse(readFileSync(join(dir, "examples", `${name}.resolved.json`), "utf8")), dir).html;

const writeJson = (file: string, content: unknown): void =>
  writeFileSync(file, existsSync(file) ? relayout(readFileSync(file, "utf8"), content) : JSON.stringify(content, null, 2) + "\n");

const runTool = (dir: string, tool: string): void => {
  if (existsSync(join(dir, "tools", tool))) spawnSync(process.execPath, [join(dir, "tools", tool), "--write"], { encoding: "utf8" });
};

/** The token files of a system copy written again from its palettes.json, by the palette generator. */
function regenerate(dir: string): string[] {
  if (!existsSync(join(generatorDir, "node_modules")))
    return ["palettes.json changed, but the palette generator's dependencies are not installed: run pnpm install in tools/palette-generator"];
  const run = spawnSync(process.execPath, ["cli.ts", "--tokens", dir], { cwd: generatorDir, encoding: "utf8" });
  if (run.error) return [`palette generator: ${run.error.message}`];
  if (run.status === 0) return [];
  const said = (run.stderr || run.stdout).trim().split("\n").filter(Boolean);
  return said.length ? said.map((l) => `palette generator: ${l}`) : [`palette generator exited with ${run.status}`];
}

/**
 * A scratch copy of a system with changes applied, its resolved interfaces and manifest written again where it has
 * the tools for them, and checked by the system's own check. Parity failures are kept apart as `release`: a changed
 * value that STYLES.md still states the old way is the release work of keeping it, not a fault of the candidate,
 * which cannot change prose. The caller removes the copy with `discard`.
 */
export const tryChanges = (system: string, changes: Changes): Trial =>
  applyChanges(system, changes, join(mkdtempSync(join(tmpdir(), "design-review-")), system), true);

/** Writes changes into the system's own folder: what keeping a session does. */
export const writeChanges = (system: string, changes: Changes): Trial => applyChanges(system, changes, systemDir(system), false);

function applyChanges(system: string, changes: Changes, dir: string, isCopy: boolean): Trial {
  // A plain copy, no links: Windows refuses symlinks without admin rights or Developer Mode. An implementation's
  // installed packages are left out: they are links under pnpm, and its generator needs none of them.
  if (isCopy) cpSync(systemDir(system), dir, { recursive: true, filter: (from) => basename(from) !== "node_modules" });
  const problems: string[] = [];
  const hasPalettes = existsSync(join(dir, "palettes.json"));
  for (const [path, content] of Object.entries(changes.files)) writeJson(join(dir, path), content);
  if (changes.files["palettes.json"]) problems.push(...regenerate(dir));
  if (changes.tokens.length) {
    const current = resolveSystem(dir);
    const types = new Map(current.combinations.flatMap((c) => Object.entries(c.tokens).map(([n, tk]) => [`${tk.file}#${n}`, tk.type])));
    const colors = changes.tokens.filter((t) => types.get(`${t.file}#${t.token}`) === "color");
    if (hasPalettes && colors.length)
      problems.push(`${colors.map((t) => t.token).join(", ")}: colors come from palettes.json, change the palette or tone there`);
    else
      try {
        preview.saveChanges(dir, { version: current.version, changes: changes.tokens });
      } catch (e) {
        problems.push((e as Error).message);
      }
  }
  // Resolved interfaces follow the definitions, as the color tokens follow palettes.json: write them again, and the
  // check then reports only what the change breaks. The manifest names every component's axes and states, so a
  // changed component file changes it too.
  runTool(dir, "resolve.mjs");
  runTool(dir, "manifest.mjs");
  // An implementation kept in impl/ follows the definitions the same way.
  preview.writeImplementations(dir);
  // A system that states values in its prose writes them from the tokens too, so a changed value takes its words along.
  runTool(dir, "stated-values.mjs");
  const data = resolveSystem(dir);
  const fails = (keep: (name: string) => boolean): string[] => data.results.filter((r) => keep(r.name)).flatMap((r) => r.fails.map((f) => `${r.name}: ${f}`));
  problems.push(...fails((name) => name !== PARITY));
  return { dir, data, problems, release: fails((name) => name === PARITY) };
}

/** Removes a scratch copy made by tryChanges. */
export const discard = (trial: Trial): void => rmSync(dirname(trial.dir), { recursive: true, force: true });

/** The files of a trial's copy that a candidate can give whole and a reader compares it with (its palettes and
 *  components), as JSON by path. Interfaces are left out: a screen candidate shows all its values. */
export function comparableFiles(trial: Trial): Map<string, unknown> {
  const files = new Map<string, unknown>();
  const read = (path: string): void => {
    files.set(path, JSON.parse(readFileSync(join(trial.dir, path), "utf8")));
  };
  if (existsSync(join(trial.dir, "palettes.json"))) read("palettes.json");
  for (const f of readdirSync(join(trial.dir, "components"))) if (f.endsWith(".json")) read(`components/${f}`);
  const extensions = join(trial.dir, "extensions");
  if (existsSync(extensions))
    for (const e of readdirSync(extensions)) {
      const folder = join(extensions, e, "components");
      if (existsSync(folder)) for (const f of readdirSync(folder)) if (f.endsWith(".json")) read(`extensions/${e}/components/${f}`);
    }
  return files;
}

/* ---------------------------------------------------------------- a system's query module */

type Run = { code: number; stdout: string; stderr: string };
const runQueryModule = (system: string, args: string[], input?: unknown): Promise<Run> =>
  new Promise((done) => {
    const child = execFile(
      process.execPath,
      [join(systemDir(system), "tools", "query.mjs"), ...args],
      { encoding: "utf8", maxBuffer: 1 << 28 },
      (error, stdout, stderr) => done({ code: error ? (typeof error.code === "number" ? error.code : 1) : 0, stdout, stderr }),
    );
    if (input !== undefined) child.stdin?.end(JSON.stringify(input));
  });

/** The systems that have a query module. */
export const querySystems = (): string[] => systemNames().filter((s) => existsSync(join(systemDir(s), "tools", "query.mjs")));

/** The operations a system's query module answers. */
export async function queryOperations(system: string): Promise<QueryOperation[]> {
  const listed = await runQueryModule(system, ["--list"]);
  if (listed.code !== 0) throw new Error(`systems/${system}/tools/query.mjs --list failed: ${listed.stderr.trim()}`);
  return JSON.parse(listed.stdout) as QueryOperation[];
}

/** One question to a system's query module, run in a fresh process so it answers from the files as they are now. */
export async function query(system: string, operation: string, input: unknown): Promise<Result<unknown, string>> {
  const answer = await runQueryModule(system, [operation, "-"], input);
  if (answer.code !== 0) return err(answer.stderr.trim() || `query exited with ${answer.code}`);
  return ok(JSON.parse(answer.stdout) as unknown);
}
