# designs

hazylua's design systems, each kept as plain text so any platform can use it: the rules in markdown, the values and components in JSON. Nothing here depends on a framework or a programming language.

## Systems

| Folder | System | For |
|---|---|---|
| [systems/self/](systems/self) | Self | The visual and behavioral identity of hazylua's own tools. Its version is in [systems/self/VERSION](systems/self/VERSION) |

## Layout

- **A design system is one folder in [systems/](systems), complete in itself:** its specification (`STYLES.md`), its tokens, its components, its changelog and version, its assets and its check. Start at the folder's `README.md`. Nothing in one system's folder depends on another's.
- **The root holds only what every system shares:** this file, [AGENTS.md](AGENTS.md), the rules for working here and for adopting a system in an app, the license files, and [tools/](tools), tooling that is not part of any definition.
- **To see a system, run `node tools/preview.mjs`.** It builds one page per system, `preview/<system>/index.html`, laid out like the design-system artifact: an overview (a cover drawn from the palette, then the specification), a view per token family in each mode and density, the contrast pairs the check measures, every component the specification names (drawn in each variant, size and state from its data where it is data, marked as prose where it is not yet), the assets and the files. A system's `tools/examples.mjs` gives the tokens that match a name pattern a small example in use. With script, every value can be adjusted where it is drawn, and "Show changes" lists the result as JSON by file and token. `node tools/preview.mjs --serve` serves the same pages at `http://127.0.0.1:5310/`, with "Save to files", which writes adjusted values into the token files, and "Commit", which commits the system's changed files to the current branch once the check passes; it never pushes. There the specification's links open the repository's files. `node tools/preview.mjs --site <folder>` writes the same pages, with the repository's files, as a static site for any host. The page is built from the definition, so it is not committed.
- **To generate palettes, run `pnpm install` and `pnpm dev` in `tools/palette-generator/`** (a page at `http://localhost:4321/designs/tools/palette-generator/`) or `node cli.ts` there. It builds tonal palettes in HCT from a few source colors and checks contrast, separation, distinguishability and meaning in both modes. Scripts and AI assistants can use it through its JSON API (described in `openapi.json`) and its MCP server. Its method and API are in [tools/palette-generator/README.md](tools/palette-generator/README.md). It is published at [hazylua.dev/designs/tools/palette-generator/](https://hazylua.dev/designs/tools/palette-generator/).
- **To judge design candidates two at a time, run `node tools/design-review/review.mjs`** (a screen at `http://127.0.0.1:5311/`). Each round draws a pair of candidates (component files, token values or palette changes, from `tools/design-review/pairs/`) with the preview's renderer, only after each passes the system's check, beside an editable panel of the values it sets. Pick one, reject both with a reason, scrap the round or try again; every round goes into a local history file. Keeping writes the picks into the system's files for a normal release and commits from the screen once the check passes. See [tools/design-review/README.md](tools/design-review/README.md).
- **The repository is published at [hazylua.dev/designs/](https://hazylua.dev/designs/)** by [tools/cloudflare/](tools/cloudflare): `node build.mjs` writes plain static files to `dist/` (it needs pnpm for the palette generator's build), and a Worker named `hazylua-designs` serves them; its code, `worker.ts`, runs only for the palette generator's API and MCP paths. The Worker has no route of its own: the site's gateway Worker owns hazylua.dev and its workers.dev address, and forwards `/designs/*` here, so both addresses serve the same paths. Below `/designs/` the paths follow the repository's folders: the design systems' site at [/designs/systems/](https://hazylua.dev/designs/systems/), the tools at [/designs/tools/](https://hazylua.dev/designs/tools/). Every push to `master` publishes it again through the Deploy workflow (`.github/workflows/deploy.yml`), which runs `npm run build` and `npx wrangler deploy` there. To publish by hand, run `npx wrangler login`, then `npm install` and `npm run deploy` in that folder. Hosting is the one platform-specific part of the repository, kept in `tools/` apart from the definitions.
- **A release is a git tag of the version alone:** `v12.0.1`. Every tag so far is Self's, the only system; up to `v12.0.0` its files were at the root.

## License

Anyone may use, change and share this for free for noncommercial purposes. Selling it or using it commercially is not allowed.

- **Source code** (everything in [tools/](tools) and the scripts in each system's `tools/` folder): [PolyForm Noncommercial 1.0.0](LICENSE).
- **The design systems' content** (specifications, tokens, components, palettes, brand assets and other documentation in [systems/](systems)): [CC BY-NC 4.0](LICENSE-CONTENT).
- **[tools/palette-generator/vendor/material-color-utilities/](tools/palette-generator/vendor/material-color-utilities)** is third-party code under its own [Apache-2.0 license](tools/palette-generator/vendor/material-color-utilities/LICENSE).

These terms cover every version of the repository, including commits made before the license files were added.

For commercial use, ask for a separate license at [hazylua@proton.me](mailto:hazylua@proton.me).
