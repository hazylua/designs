import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const SELF_WEB = "systems/self/impl/html-css-js";

const semver = (v) => v.split(".").map(Number);
const newestFirst = (a, b) => {
  const [x, y] = [semver(a), semver(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i];
  return 0;
};

const build = (system, out) => execFileSync(process.execPath, [join(system, "impl", "html-css-js", "tools", "build.mjs"), out], { stdio: "inherit" });

export function buildSelfWeb(repo, root) {
  const out = join(root, ...SELF_WEB.split("/"));
  const system = join(repo, "systems", "self");
  const current = readFileSync(join(system, "VERSION"), "utf8").trim();
  build(system, out);
  const versions = [];
  const tags = execFileSync("git", ["tag", "--list", "v*"], { cwd: repo, encoding: "utf8" }).split("\n").filter(Boolean);
  for (const tag of tags) {
    const version = tag.slice(1);
    if (!/^\d+\.\d+\.\d+$/.test(version)) continue;
    if (spawnSync("git", ["cat-file", "-e", `${tag}:${SELF_WEB}/tools/build.mjs`], { cwd: repo }).status !== 0) continue;
    const scratch = mkdtempSync(join(tmpdir(), "self-web-release-"));
    try {
      writeFileSync(join(scratch, "release.tar"), execFileSync("git", ["archive", "--format=tar", tag, "systems/self"], { cwd: repo, maxBuffer: 1 << 30 }));
      execFileSync("tar", ["-xf", join(scratch, "release.tar"), "-C", scratch]);
      build(join(scratch, "systems", "self"), join(out, version));
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
    versions.push(version);
  }
  if (!versions.includes(current)) {
    build(system, join(out, current));
    versions.push(current);
  }
  const page = readFileSync(join(repo, SELF_WEB, "examples", "components.html"), "utf8");
  for (const file of ["self-web.css", "themes.css", "drawings.css"]) if (!page.includes(`href="../${file}"`)) throw new Error(`${SELF_WEB}/examples/components.html no longer links ../${file}`);
  mkdirSync(join(out, "examples"), { recursive: true });
  writeFileSync(join(out, "examples", "components.html"), page.replace('href="../self-web.css"', 'href="../self-web.min.css"').replace('href="../themes.css"', 'href="../themes.min.css"').replace('href="../drawings.css"', 'href="../drawings.min.css"'));
  return { current, versions: versions.sort(newestFirst) };
}

export function selfWebHeaders(versions) {
  const at = `/designs/${SELF_WEB}`;
  return [`${at}/*\n  Access-Control-Allow-Origin: *\n`, ...versions.map((v) => `${at}/${v}/*\n  Cache-Control: public, max-age=31536000, immutable\n`)].join("");
}
