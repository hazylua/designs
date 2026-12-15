// SELF Web on the site: what a page links to use SELF in HTML and CSS, at the path of SELF Web's folder,
// designs/systems/self/impl/html-css-js/. The current release is at the folder itself, and every release from the first
// with a build in a folder named by its version, built from that release's own tag with the tools it had, so a
// version's files never change. Tooling, not part of any definition: Node 22.18 or later and git.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** SELF Web's folder in the repository, which is also its path under /designs/. */
export const SELF_WEB = "systems/self/impl/html-css-js";

const semver = (v) => v.split(".").map(Number);
const newestFirst = (a, b) => {
  const [x, y] = [semver(a), semver(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i];
  return 0;
};

/** Runs a SELF Web build, from the SELF folder `system`, into `out`. */
const build = (system, out) => execFileSync(process.execPath, [join(system, "impl", "html-css-js", "tools", "build.mjs"), out], { stdio: "inherit" });

/**
 * Writes SELF Web under `root` (the site's designs/ folder) from the repository at `repo`, a clone with its release tags:
 * the checkout's release at SELF_WEB, each release in SELF_WEB/<version>/, and the component page drawn with the checkout's.
 * Returns the versions, newest first, and the checkout's.
 */
export function buildSelfWeb(repo, root) {
  const out = join(root, ...SELF_WEB.split("/"));
  const system = join(repo, "systems", "self");
  const current = readFileSync(join(system, "VERSION"), "utf8").trim();
  build(system, out);
  // Each release from its tag, so a version's folder holds what was released even when main has moved on. A release
  // before SELF Web had a build has none to serve.
  const versions = [];
  const tags = execFileSync("git", ["tag", "--list", "v*"], { cwd: repo, encoding: "utf8" }).split("\n").filter(Boolean);
  for (const tag of tags) {
    const version = tag.slice(1);
    if (!/^\d+\.\d+\.\d+$/.test(version)) continue;
    if (spawnSync("git", ["cat-file", "-e", `${tag}:${SELF_WEB}/tools/build.mjs`], { cwd: repo }).status !== 0) continue;
    const scratch = mkdtempSync(join(tmpdir(), "self-web-release-"));
    try {
      // The release's whole SELF folder, since its build checks its files against its own definition.
      writeFileSync(join(scratch, "release.tar"), execFileSync("git", ["archive", "--format=tar", tag, "systems/self"], { cwd: repo, maxBuffer: 1 << 30 }));
      execFileSync("tar", ["-xf", join(scratch, "release.tar"), "-C", scratch]);
      build(join(scratch, "systems", "self"), join(out, version));
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
    versions.push(version);
  }
  // The push that brings a release in deploys before the Tag release workflow has tagged it: that release is the
  // checkout itself.
  if (!versions.includes(current)) {
    build(system, join(out, current));
    versions.push(current);
  }
  // The component page, drawn with the current release's one file instead of its five.
  const page = readFileSync(join(repo, SELF_WEB, "examples", "components.html"), "utf8");
  if (!page.includes('href="../self-web.css"')) throw new Error(`${SELF_WEB}/examples/components.html no longer links ../self-web.css`);
  mkdirSync(join(out, "examples"), { recursive: true });
  writeFileSync(join(out, "examples", "components.html"), page.replace('href="../self-web.css"', 'href="../self-web.min.css"'));
  return { current, versions: versions.sort(newestFirst) };
}

/**
 * The _headers lines for SELF Web: any site may load its fonts, which a browser fetches with CORS, and a version's
 * folder never changes, so it is cached for good.
 */
export function selfWebHeaders(versions) {
  const at = `/designs/${SELF_WEB}`;
  return [`${at}/*\n  Access-Control-Allow-Origin: *\n`, ...versions.map((v) => `${at}/${v}/*\n  Cache-Control: public, max-age=31536000, immutable\n`)].join("");
}
