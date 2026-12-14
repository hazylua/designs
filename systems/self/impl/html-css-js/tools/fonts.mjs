// Copies the font files fonts.css names from their Fontsource packages into fonts/, with each family's license.
// Tooling, not part of the definition: Node 20 or later, after `pnpm install` in this folder.
//
//   pnpm fonts
//
// The faces come from tools/generate.mjs, so a component that starts using a new family or weight needs this run
// again; SELF's check fails while a face fonts.css names has no file.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fontFaces } from "./generate.mjs";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(here, "fonts");
mkdirSync(out, { recursive: true });
const packages = new Set();
for (const face of fontFaces()) {
  const from = join(here, "node_modules", face.package, "files", face.file);
  if (!existsSync(from)) throw new Error(`${face.package} has no ${face.file}: run pnpm install, or the family has no such weight or subset`);
  copyFileSync(from, join(out, face.file));
  packages.add(face.package);
}
// A family's license travels with its files: the SIL Open Font License for most, the Ubuntu Font Licence for Ubuntu.
for (const pkg of packages) {
  const dir = join(here, "node_modules", pkg);
  const license = readdirSync(dir).find((f) => /^licen[sc]e/i.test(f));
  if (!license) throw new Error(`${pkg} has no license file`);
  copyFileSync(join(dir, license), join(out, `${pkg.split("/")[1]}-LICENSE.txt`));
}
console.log(`copied ${fontFaces().length} font files and ${packages.size} licenses into fonts/`);
