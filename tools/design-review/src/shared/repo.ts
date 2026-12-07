// Where the repository is: the folder above the working directory that holds systems/ and tools/preview.mjs. The tool
// runs from its own folder (pnpm dev, pnpm start) or from the repository's root, so it looks up from there.
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

function findRepo(from: string): string {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    if (existsSync(join(dir, "systems")) && existsSync(join(dir, "tools", "preview.mjs"))) return dir;
    if (dirname(dir) === dir) throw new Error(`no designs repository above ${from}: run the tool from inside it`);
  }
}

export const repoDir = findRepo(process.cwd());
/** This tool's folder: its plans/ and history/ are here. */
export const toolDir = join(repoDir, "tools", "design-review");
