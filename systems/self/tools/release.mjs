import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tools = dirname(fileURLToPath(import.meta.url));
const root = join(tools, "..");
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

export const compareVersions = (a, b) => {
  const [x, y] = [a, b].map((v) => v.match(SEMVER).slice(1).map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return Math.sign(x[i] - y[i]);
  return 0;
};

export function nextVersion(version, kind) {
  const [major, minor, patch] = version.match(SEMVER).slice(1).map(Number);
  if (kind === "major") return `${major + 1}.0.0`;
  if (kind === "minor") return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

export function withEntry(changelog, version, date, entry) {
  const at = changelog.search(/^## \[/m);
  const block = `## [${version}] - ${date}\n\n${entry.trim()}\n\n`;
  return at < 0 ? `${changelog.trimEnd()}\n\n${block}` : changelog.slice(0, at) + block + changelog.slice(at);
}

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
  run("wordmark.mjs", ["--write"]);
  run("resolve.mjs", ["--write"]);
  run("manifest.mjs", ["--write"]);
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
