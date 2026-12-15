// Readies the folder to be packed as @hazylua/self-mirror; npm and pnpm run it before `pack` and `publish`. It writes
// dist/ (tools/build.mjs: mirror.min.css and its fonts), which the package carries for pages that link one file, and
// copies the repository's two licenses beside package.json, since a package carries only its own folder: LICENSE for
// the tools, LICENSE-CONTENT for the CSS, which holds SELF's content. Both copies are ignored by git.
// Tooling, not part of the definition: plain Node 20 or later, no dependencies.
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(here, "..", "..", "..", "..");

execFileSync(process.execPath, [join(here, "tools", "build.mjs")], { stdio: "inherit" });
for (const f of ["LICENSE", "LICENSE-CONTENT"]) copyFileSync(join(repo, f), join(here, f));
