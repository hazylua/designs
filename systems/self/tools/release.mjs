// Writes a release of Self: the new version everywhere the check wants it, and its CHANGELOG entry. Tooling, not part
// of the definition: plain Node 20 or later, no dependencies.
//
//   node systems/self/tools/release.mjs <version> < entry.md
//
// The entry is the release's text without its heading, in the CHANGELOG's entry format: a summary, then `### Breaking`
// (each item ending "Do: …"), `### Added`, `### Changed` or `### Removed`. This writes VERSION, the version in
// tokens.json, the version each interface is written against (examples/ and the test fixtures), the entry under
// `## [<version>] - <today>` at the top of CHANGELOG.md, the values STYLES.md states, the resolved interfaces, the
// manifest, and each implementation in impl/ (its package.json version and the files its generator writes); then runs
// the check and exits with its code. It never commits.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tools = dirname(fileURLToPath(import.meta.url));
const root = join(tools, "..");
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/** -1, 0 or 1 as version `a` is older than, equal to or newer than `b`. */
export const compareVersions = (a, b) => {
  const [x, y] = [a, b].map((v) => v.match(SEMVER).slice(1).map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return Math.sign(x[i] - y[i]);
  return 0;
};

/** The version after `version` for a release of `kind` (major, minor or patch). */
export function nextVersion(version, kind) {
  const [major, minor, patch] = version.match(SEMVER).slice(1).map(Number);
  if (kind === "major") return `${major + 1}.0.0`;
  if (kind === "minor") return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** CHANGELOG.md with `entry` as its newest release, above the first entry already there. */
export function withEntry(changelog, version, date, entry) {
  const at = changelog.search(/^## \[/m);
  const block = `## [${version}] - ${date}\n\n${entry.trim()}\n\n`;
  return at < 0 ? `${changelog.trimEnd()}\n\n${block}` : changelog.slice(0, at) + block + changelog.slice(at);
}

/** A JSON file's text with its top-level "version" (or, in tokens.json, the one under $extensions) set, the layout kept. */
const withVersion = (text, from, to) => text.replace(`"version": "${from}"`, `"version": "${to}"`);

const run = (tool, args = []) => spawnSync(process.execPath, [join(tools, tool), ...args], { encoding: "utf8", stdio: "inherit" });

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const version = process.argv[2] ?? "";
  const current = readFileSync(join(root, "VERSION"), "utf8").trim();
  if (!SEMVER.test(version)) throw new Error(`give the new version as MAJOR.MINOR.PATCH, not "${version}"`);
  if (compareVersions(version, current) <= 0) throw new Error(`${version} is not newer than ${current}`);
  const entry = readFileSync(0, "utf8");
  if (!entry.trim()) throw new Error("give the CHANGELOG entry on standard input");

  writeFileSync(join(root, "VERSION"), `${version}\n`);
  const write = (file) => writeFileSync(file, withVersion(readFileSync(file, "utf8"), current, version));
  write(join(root, "tokens.json"));
  for (const dir of [join(root, "examples"), join(tools, "test", "fixtures")])
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith(".interface.json")) write(join(dir, f));
  const changelog = join(root, "CHANGELOG.md");
  writeFileSync(changelog, withEntry(readFileSync(changelog, "utf8"), version, new Date().toISOString().slice(0, 10), entry));
  run("stated-values.mjs", ["--write"]);
  run("resolve.mjs", ["--write"]);
  run("manifest.mjs", ["--write"]);
  // Each implementation kept in impl/ takes the version and is written again from the definition.
  const impl = join(root, "impl");
  if (existsSync(impl))
    for (const d of readdirSync(impl, { withFileTypes: true }).filter((e) => e.isDirectory())) {
      const pkg = join(impl, d.name, "package.json");
      if (existsSync(pkg)) write(pkg);
      const generator = join(impl, d.name, "tools", "generate.mjs");
      if (existsSync(generator)) spawnSync(process.execPath, [generator, "--write"], { encoding: "utf8", stdio: "inherit" });
    }
  process.exitCode = run("check.mjs").status ?? 1;
}
