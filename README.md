# designs

hazylua's design systems, each kept as plain text so any platform can use it: the rules in markdown, the values and components in JSON. Nothing here depends on a framework or a programming language.

## Systems

| Folder | System | For |
|---|---|---|
| [systems/self/](systems/self) | Self | The visual and behavioral identity of hazylua's own tools. Its version is in [systems/self/VERSION](systems/self/VERSION) |

## Layout

- **A design system is one folder in [systems/](systems), complete in itself:** its specification (`STYLES.md`), its tokens, its components, its changelog and version, its assets and its check. Start at the folder's `README.md`. Nothing in one system's folder depends on another's.
- **A system's implementations are packages in its `impl/` folder, one per platform,** generated from its definition and checked against it. Self's HTML and CSS implementation, SELF Web, is in [systems/self/impl/html-css-js/](systems/self/impl/html-css-js).
- **The root holds only what every system shares:** this file, [AGENTS.md](AGENTS.md), the rules for working here and for adopting a system in an app, the license files, and [tools/](tools), tooling that is not part of any definition.
- **To see a system, run `node tools/preview.mjs`.** It builds one page per system, `preview/<system>/index.html`, laid out like the design-system artifact: an overview (a cover drawn from the palette, then the specification), a view per token family in each mode and density, the contrast pairs the check measures, every component the specification names (drawn in each variant, size and state from its data where it is data, marked as prose where it is not yet), the assets and the files. A system's `tools/examples.mjs` gives the tokens that match a name pattern a small example in use. With script, every value can be adjusted where it is drawn, and "Show changes" lists the result as JSON by file and token. `node tools/preview.mjs --serve` serves the same pages at `http://127.0.0.1:5310/`, with "Save to files", which writes adjusted values into the token files, and "Commit", which commits the system's changed files to the current branch once the check passes; it never pushes. There the specification's links open the repository's files. `node tools/preview.mjs --site <folder>` writes the same pages, with the repository's files, as a static site for any host. The page is built from the definition, so it is not committed.
- **To generate palettes, run `pnpm install` and `pnpm dev` in `tools/palette-generator/`** (a page at `http://localhost:4321/designs/tools/palette-generator/`) or `node cli.ts` there. It builds tonal palettes in HCT from a few source colors and checks contrast, separation, distinguishability and meaning in both modes. Scripts and AI assistants can use it through its JSON API (described in `openapi.json`) and its MCP server. Its method and API are in [tools/palette-generator/README.md](tools/palette-generator/README.md). It is published at [hazylua.dev/designs/tools/palette-generator/](https://hazylua.dev/designs/tools/palette-generator/).
- **To judge design candidates two at a time, run `pnpm install`, `pnpm build` and `pnpm start` in `tools/design-review/`** (a local app at `http://127.0.0.1:5311/`, and an MCP server for agents at `http://127.0.0.1:5311/mcp`; it is never published). Ask in its chat for a session on a theme; an agent turns it into rounds, each a pair of candidates (component files, token values, palette changes or whole screens) drawn with the preview's renderer only after each passes the system's check, beside an editable panel of the values it sets. Pick one, keep the system as it is, or retry with a reason. A pick is committed at once; finishing the session commits its release, and retried rounds go into a follow-up session. See [tools/design-review/README.md](tools/design-review/README.md).
- **To see what SELF Web gives a page, run `node tools/self-web-preview/build.mjs`** and serve `tools/self-web-preview/dist/`. It writes the SELF Web preview, a static site drawn with nothing but SELF Web: every token with its value in each mode and density, the palettes, the type, the space scale and the utility classes, every component with its examples, axes, states, anatomy and markup, and the icon catalog. Every page is written from the definition, so it is not committed. It is published at [hazylua.dev/designs/tools/self-web-preview/](https://hazylua.dev/designs/tools/self-web-preview/). See [tools/self-web-preview/README.md](tools/self-web-preview/README.md).
- **To draw a resolved interface as a page, run `node tools/adapters/html.mjs systems/self/examples/<name>.resolved.json --out <file.html>`.** It is an HTML adapter: it translates the resolved specification into HTML and CSS, adding nothing, and lists what it does not draw yet (lines, and the parts a state or condition changes, since a page shows the screen at rest). The review tool draws screen candidates with it.
- **The repository is published at [hazylua.dev/designs/](https://hazylua.dev/designs/)** by [tools/cloudflare/](tools/cloudflare): `node build.mjs` writes plain static files to `dist/` (it needs pnpm for the palette generator's build), and a Worker named `hazylua-designs` serves them; its code, `worker.ts`, runs only for the palette generator's API and MCP paths. The Worker has no route of its own: the site's gateway Worker owns hazylua.dev and its workers.dev address, and forwards `/designs/*` here, so both addresses serve the same paths. Below `/designs/` the paths follow the repository's folders: the design systems' site at [/designs/systems/](https://hazylua.dev/designs/systems/), the tools at [/designs/tools/](https://hazylua.dev/designs/tools/). Every push to `main` publishes it again through the Deploy workflow (`.github/workflows/deploy.yml`), which runs `npm run build` and `npx wrangler deploy` there. To publish by hand, run `npx wrangler login`, then `npm install` and `npm run deploy` in that folder. Hosting is the one platform-specific part of the repository, kept in `tools/` apart from the definitions.
- **A release is a git tag of the version alone:** `v12.0.1`. Every tag so far is Self's, the only system; up to `v12.0.0` its files were at the root.

## Generating interfaces with AI

An agent writes an interface as data, an `<name>.interface.json` file of patterns and components ([systems/self/README.md](systems/self/README.md), "Interfaces"), and the system checks it. The agent chooses what to place; every value comes from the system's resolution. This is the reference prompt:

> Generate an interface using this design system. Identify the information hierarchy, select appropriate documented patterns, compose available components, and resolve every visual property through the design-system specification. Do not introduce undocumented tokens, components or styling decisions. Follow all MUST constraints, justify deviations from SHOULD recommendations, and validate the resulting composition. Report any requirement that cannot be fulfilled using the existing system.

### Connecting an agent

- **Through MCP:** start the design-review app (`pnpm build && pnpm start` in `tools/design-review/`) and add `http://127.0.0.1:5311/mcp` to the client as a Streamable HTTP server (in Claude Code, `claude mcp add --transport http design-review http://127.0.0.1:5311/mcp`). Its tools are the system's questions (below) and the review tools: `await_request` takes a session a person asked for on the review screen, `propose_session` answers it with the session's rounds, `say` tells the person why it cannot, and `get_session` reads a session's verdicts and reasons. The app can also start an agent itself for each request; Claude Code is configured by default and any other command-line agent can be added (see [tools/design-review/README.md](tools/design-review/README.md)).
- **Without MCP:** the same questions as a command, `node systems/self/tools/query.mjs <operation> [<json>]`; `--list` prints each operation with its input.
- **Without the repository:** the manifest and every file are published under [hazylua.dev/designs/systems/self/](https://hazylua.dev/designs/systems/self/), starting at `manifest.json`. Validation needs the repository.

### Retrieving the specification

Before writing, an agent reads what it needs, in this order:

1. `get_manifest`: every context, token, component, pattern, rule and example by name. Nothing outside it exists.
2. `get_rules` with level `must`, and `read_file` for `STYLES.md` when the screen needs the reasoning behind a rule.
3. `find_patterns` with the requirement in plain words, then `get_pattern` for the frame and the compositions it chooses, and `get_component` for each component it places: its axes, slots, grounds and examples.
4. `list_tokens` only to explain a value; an interface never names a token.

### The contract

- Use only the components, patterns, choices and states the manifest lists. Never invent a variant, a token or a value; an interface has no place for a style.
- Follow every MUST. Depart from a SHOULD only with a reason, recorded in the interface's `deviations` by the rule's id.
- A requirement the system cannot meet goes under `unsupported`, with what the system lacks. It is never met by improvising.
- Validate with `validate_interface` (or the check, with the file in `examples/`) until it passes, and use `resolve_interface` to explain any value.

[examples/alert-settings.interface.json](systems/self/examples/alert-settings.interface.json) was written this way, by an agent through the MCP tools; three of its requirements are recorded as unsupported. [tools/test/fixtures/rejected.interface.json](systems/self/tools/test/fixtures/rejected.interface.json) improvises, and validation answers:

```text
root > actions[0]: chooses variant tertiary, which button does not have
root > actions[1]: chooses tone #ff6600, which dot does not have
root > content[0]: the component color-picker, which this slot does not accept (it accepts panel, notice, …)
root > content[0]: color-picker is not a component
deviations[0] departs from nothing-shifts, a MUST rule: a MUST cannot be departed from
```

## License

Anyone may use, change and share this for free for noncommercial purposes. Selling it or using it commercially is not allowed.

- **Source code** (everything in [tools/](tools), the scripts in each system's `tools/` folder, and the implementations in each system's `impl/` folder, apart from the font files below): [PolyForm Noncommercial 1.0.0](LICENSE).
- **The design systems' content** (specifications, tokens, components, palettes, brand assets and other documentation in [systems/](systems)): [CC BY-NC 4.0](LICENSE-CONTENT).
- **[systems/self/impl/html-css-js/fonts/](systems/self/impl/html-css-js/fonts)** holds font files copied from [Fontsource](https://fontsource.org), each family under its own license, beside it: the SIL Open Font License 1.1 for IBM Plex and Lilex, the Ubuntu Font Licence 1.0 for Ubuntu.
- **[systems/self/icons/](systems/self/icons)** holds glyphs copied from [Lucide](https://lucide.dev), under its own [ISC license, MIT for the icons derived from Feather](systems/self/icons/LICENSE).
- **[tools/palette-generator/vendor/material-color-utilities/](tools/palette-generator/vendor/material-color-utilities)** is third-party code under its own [Apache-2.0 license](tools/palette-generator/vendor/material-color-utilities/LICENSE).

These terms cover every version of the repository, including commits made before the license files were added.

For commercial use, ask for a separate license at [hazylua@proton.me](mailto:hazylua@proton.me).
