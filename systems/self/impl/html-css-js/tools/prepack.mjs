import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(here, "..", "..", "..", "..");

execFileSync(process.execPath, [join(here, "tools", "build.mjs")], { stdio: "inherit" });
for (const f of ["LICENSE", "LICENSE-CONTENT"]) copyFileSync(join(repo, f), join(here, f));
