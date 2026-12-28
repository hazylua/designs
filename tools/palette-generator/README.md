# Palette generator

Phase 2A of the Self plan: a deterministic way to generate Self's color palettes from a few colors, and to check them. Since Self 18.0.0 (phase 2B) every Self color comes from it: `systems/self/palettes.json` is Self's config, and this tool writes the result into Self's token files (see [Design-system tokens](#design-system-tokens)). A changed color still becomes part of Self only through a normal release.

The page is unstyled on purpose (browser defaults, the generated colors as swatches) until it adopts Self.

The same engine answers over HTTP as JSON and as an MCP server, so scripts and AI assistants can use it without the page (see [API and MCP](#api-and-mcp)).

```bash
cd tools/palette-generator
pnpm install
pnpm dev                       # the page, API and MCP server at http://localhost:4321/designs/tools/palette-generator/
pnpm build && pnpm start       # the production build on plain Node (PORT and HOST set the address)
pnpm verify                    # astro check, oxlint, dependency-cruiser, oxfmt --check and vitest
node cli.ts [config.json]      # JSON on stdout; exit 1 if an error-level check fails, 2 on a bad config
node cli.ts --examples         # regenerates examples/*.json
node cli.ts --tokens ../../systems/self   # writes Self's color tokens from its palettes.json
```

Node 22.18 or later (it runs `cli.ts` without a build) and pnpm. Built on the web starter stack: Astro with the Server module (Node adapter), React for the page, Zod at the API boundary.

## Layout

The code follows domain buckets: each folder under `src/` exposes its public surface in `index.ts`, and dependency-cruiser fails the lint when one reaches into another's files.

| Path | What |
|---|---|
| `src/palettes/` | The engine. Pure TypeScript in `rules/`, with no DOM, no Node APIs and no I/O, so the page, the CLI, the API and the MCP server run the same code. `rules/defaults.ts` holds every default value with the reason for it; `types.ts` the shapes of the config and the result. `generate()` returns a result: the palettes, or a config error with a stable code. |
| `src/tokens/` | Generated palettes as a design system's color tokens: `standaloneConfigs()` makes a config per theme, independent of `defaults.ts`; `tokenFiles()` writes each theme's colors and turns each role into an alias. Pure; `tokens.test.ts` is also the drift test for every system with a `palettes.json`. |
| `src/api/` | The HTTP API. `operations.ts` is a table of what it can do; `wire.ts` the Zod schemas of each request and response; `handler.ts` a plain fetch handler (web-standard `Request` in, `Response` out); `openapi.ts` and `llms.ts` build `openapi.json` and `llms.txt` from the same table. |
| `src/mcp/` | The MCP server: one tool per API operation, with the same schemas. |
| `src/editor/` | The page: a React island (`PaletteGenerator.tsx`), its state and the changes to it as plain functions (`state.ts`), and its message catalog (`messages.ts`). |
| `src/app/` | Wiring: the page layout, the path the tool is served at (`paths.ts`), and `server.ts`, which answers the API and MCP routes for hosts that run code beside static files. |
| `src/pages/` | Astro's routes: the page, `openapi.json` and `llms.txt` (built as static files), and `api/[operation]` and `mcp` (run on request). |
| `cli.ts` | Command line. |
| `examples/` | Representative configs (`<name>.config.json`) and what they generate (`<name>.json`). The tests fail when the two drift apart. |
| `vendor/material-color-utilities/` | The HCT color model and tonal palettes from Material Color Utilities 0.4.0, unchanged. |

## Method

### Color space

Everything happens in **HCT** (hue, chroma, tone), Material's color model: hue and chroma from CAM16, tone is CIE L\*. Tone is what makes the method work. Two colors at the same tone have nearly the same WCAG luminance, whatever their hue, so contrast is decided by tone distance alone, and a role defined as "palette P at tone T" has predictable contrast for any source color. Distances between colors are measured in **CAM16-UCS** (ΔE′), the uniform space that comes with the same model.

### Pipeline

1. **Resolve the config.** The caller's config is merged over `engine/defaults.mjs`: palettes and roles one entry at a time (`null` removes one), `harmonize` key by key, `tones` and each list of checks whole. Any reference to a palette or role that does not exist, a cycle between palettes or an out-of-range number is an error with a stable code (`invalid-color`, `unknown-palette`, `palette-cycle`, `invalid-number`, ...). Nothing falls back silently.
2. **Resolve each palette's hue and chroma.** A palette comes either from a `source` color (its hue and chroma; `chroma` can override), a stated `hue` and `chroma`, or `from` another palette (its hue plus `hueShift`, with `chroma` and an optional `chromaFactor` cap relative to the base).
3. **Harmonize** the palettes marked `harmonize`. Material's rule: rotate the hue toward the target (`harmonize.toward`, the primary by default) by `amount` of the difference (0.5), at most `maxRotation` degrees (15). When the target's chroma is below `minChroma` (8) its hue is noise, so nothing rotates. Self 17's accent, `#111111`, is such a grey.
4. **Hold hue bands.** A palette with a `hueBand` keeps its hue inside it. A hue that harmonization pushed out is moved to the nearest edge. This is what keeps danger red, warning amber and success green next to any primary.
5. **Generate tones.** Material's `TonalPalette` at every tone in `tones`. The default is Material's 24 tones, dense at both ends where surfaces sit, but any list from 0 to 100 works (`examples/teal-fine-tones` uses 22 tones in steps of 5).
6. **Resolve roles.** A role is a palette and a tone per mode, for example `primary: light ["primary", 40], dark ["primary", 80]`. The defaults define only the roles the checks need; Self's full role set is in `systems/self/palettes.json`, one role per color token.
7. **Validate** (below), and return everything with a trace.

The output is `{ generator, input, palettes, roles, validation }`. Each palette carries its final hue, chroma, key color, its tones as hex, and a `trace` of the steps from source to result (source or stated hue, derive, harmonize, hue band), so any value can be followed back to the input and rule that produced it.

### Default palettes

| Palette | Made from | Why |
|---|---|---|
| primary | `#5b6270`, Self's brand haze | The one chromatic color in Self's identity today. |
| secondary | primary, chroma 16, at most 0.44 of primary's | Material's tonal spot (primary 36, secondary 16). The cap keeps the proportion when the primary is quieter than 36. |
| tertiary | primary + 60°, chroma 24, at most 0.67 of primary's | Same, for Material's tertiary. |
| neutral | primary, chroma 2, at most primary's | Below Material's 4: Self's surfaces are restrained (Self 17's are chroma 0). |
| neutralVariant | primary, chroma 6, at most primary's | Below Material's 8, for outlines and muted text. |
| danger | `#b3261e`, harmonized, hue 10–40 | Self 17's danger, which is also Material's error. |
| warning | `#835a00`, harmonized, hue 60–95 | Self 17's warning. |
| success | `#25683f`, harmonized, hue 130–170 | Self 17's success. |

### Validation

Every check runs in light and dark mode. Each result records what was measured, what was required and at which level. `error` fails the run, `warning` is reported only.

| Check | Measures | Default |
|---|---|---|
| contrast | WCAG 2 contrast ratio between two roles | 4.5:1 for text, accent and status colors on surfaces and for on-colors on their fills, 3:1 for the outline. Errors. |
| separation | L\* difference between roles that sit on each other | surface and surfaceContainer at least 3 apart. Error. |
| distinct | CAM16-UCS distance between every pair of primary, danger, warning and success, with typical vision and with protanopia, deuteranopia and tritanopia simulated (Machado et al. 2009, full severity) | 10 with typical vision (error), 5 with a deficiency (warning). |
| semantic | The hue and chroma of danger, warning and success at their role tones | Within the palette's hue band ±5° (gamut mapping moves hue slightly at the ends) and chroma of 5 or more. Error. |

The distinct thresholds are calibrated on Self 17. Its status colors and brand haze are at least 11.3 apart with typical vision. Under deuteranopia, though, danger and warning are only 2.0 apart. Self never carries status by color alone (an icon and text go with it), so a deficiency failure is a warning, not an error.

The defaults pass every check. One default exists because of a check: dark danger sits at tone 70, not 80 like the other status roles. At 80 it was 9 from warning and 3 from success under deuteranopia. Self 17's own dark danger is at tone 66.

### Examples

| Example | Primary | Result |
|---|---|---|
| `self` | `#5b6270` (defaults) | passes, no warnings |
| `self-17-accent` | `#111111` | passes. Harmonization is skipped because the primary is grey. One deuteranopia warning (danger and warning), the same weakness Self 17 has. |
| `blue` | `#2a78d6` | passes, no warnings |
| `orange` | `#c2570c` | fails: an orange primary is too close to danger and warning, and harmonization pulls them closer still |
| `teal-fine-tones` | `#008f8f`, 22 tones | fails: a teal primary is too close to success, which the hue band already holds at 170 |

The failing examples are on purpose. They show what the checks catch.

## Limits and open questions

- **Harmonization only pulls.** With a primary whose hue sits near a status hue (orange, teal), harmonizing makes them closer. The checks report it, but the generator does not fix it. Options for later: harmonize away from a nearby primary, skip harmonization within some angle, or give status roles different tones from the primary.
- **Separation is measured in L\*,** while Self 17's check states surface steps as contrast ratios (1.08:1 between surfaces). Self's `palettes.json` leaves contrast and separation to Self's own check, which measures them on every component; the two measures could still become one rule.
- **CVD simulation** is the Machado model at full severity on sRGB: a standard approximation, not a guarantee for every viewer.
- **The page has one language.** The catalog is ready for others, but the right-to-left and pseudo-locales AGENTS.md asks of apps are not added yet. API and MCP responses are data and error codes, not translated text.
- **What came from ui-color-utils.** The engine replaces `src/core/scheme.ts` in [hazylua/ui-color-utils](https://github.com/hazylua/ui-color-utils), which builds fixed Material schemes through `SchemeTonalSpot` and friends. Here every palette rule is data, so the method belongs to Self and can be checked. From that repository: the hex normalization, and the idea of a scheme as a pure function that runs on server and client alike.

## Design-system tokens

A design system in `systems/` takes its colors from here by holding a `palettes.json`: one or more color themes, each with a name, its palettes and its roles, and the `harmonize` settings and checks they share. Everything is stated, so a change to `defaults.ts` never changes a system. Roles are named after the system's color tokens, and every theme has the same ones. `node cli.ts --tokens <system-folder>` generates it and writes:

- each theme's colors in `tokens/themes/<theme>.json`, one token per role and mode, `color-palette-<role>-<mode>`;
- each role token's `$value` as an alias to its color in that mode, in `tokens/light.json` and `tokens/dark.json`. The aliases are the same for every theme. `$type` and `$description` are kept, and a role with no token is an error.

It also writes `schemas/palettes.schema.json`, the JSON Schema of `palettes.json` made from the same strict Zod schema the API uses (`systemPaletteConfig` in `src/api/wire.ts`), so the system's own check can validate `palettes.json` with no dependencies. The token files stay plain data that the check reads. `src/tokens/tokens.test.ts` regenerates every system that has a `palettes.json` and fails when its files differ, so a color changed by hand, or a generator change that moves a color, fails CI until it is released. The same test parses `palettes.json` with the strict schema, so a misspelled key fails, and fails when the committed `schemas/palettes.schema.json` differs from the generator's, so the config format can't change without every system's copy changing with it.

## API and MCP

Every operation answers `GET` with query parameters and `POST` with a JSON body, below the tool's path (`/designs/tools/palette-generator/` on hazylua.dev):

| Operation | Path | What |
|---|---|---|
| `getDefaults` | `api/defaults` | The complete default config. |
| `generatePalettes` | `api/generate` | The pipeline above: a config's changes in, `{ generator, input, palettes, roles, validation }` out. Over GET, the config goes as JSON in `config`. |
| `measureContrast` | `api/contrast` | WCAG 2 ratio of `foreground` on `background`, and which thresholds it meets. |
| `measureDistance` | `api/distance` | CAM16-UCS distance between `a` and `b`, with typical vision and each simulated deficiency. |
| `simulateColorVision` | `api/simulate` | A `color` as seen with protanopia, deuteranopia and tritanopia. |

```bash
curl -X POST https://hazylua.dev/designs/tools/palette-generator/api/generate -d '{"palettes":{"primary":{"source":"#2a78d6"}}}'
```

Errors are `{ "error": { "code", "detail" } }`: 400 for a malformed request (not JSON, or not the schema; the detail lists each issue by path), 422 for a config the engine can't use (its code, such as `unknown-palette`), 404 for an unknown operation. Failed checks are not errors: they are in `validation`. Responses allow any origin, since the API is public, read-only and uses no cookies.

`openapi.json` describes every operation, and `llms.txt` is a short guide for language models. Both are built from the operations table, as are the MCP tools.

`mcp` is an MCP server over Streamable HTTP: add `https://hazylua.dev/designs/tools/palette-generator/mcp` to an AI client as a remote MCP server, with no authentication. Its tools are the operations above, with the same input and output schemas, marked read-only. It is stateless (no session, plain JSON responses, no event stream), so it runs on any host without storage.

## Serving it

`pnpm build` writes the page, `openapi.json` and `llms.txt` to `dist/client/`, and a Node server for everything, the API and MCP routes included, to `dist/server/entry.mjs`. Astro's `base` is the path in `src/app/paths.ts`, so the build serves at that path on any host.

On hazylua.dev, the designs Worker ([tools/cloudflare/](../cloudflare)) serves `dist/client/` as static files and runs `src/app/server.ts` for the API and MCP paths only. It is also at the site's workers.dev address under the same path. Every push to `main` publishes it again.

## Vendor

`vendor/material-color-utilities/` holds 8 files of [@material/material-color-utilities](https://www.npmjs.com/package/@material/material-color-utilities) 0.4.0 (Apache 2.0, `LICENSE` beside them), copied unchanged apart from removing source-map comments: `hct/` (HCT, CAM16, the solver, viewing conditions), `palettes/tonal_palette.js` and three of `utils/`. They are vendored because the package's `exports` map blocks importing single modules and its full entry point fails to load in 0.4.0 (an import without its `.js` extension in `scheme/`). Vendoring also pins the color math the examples depend on. To update, copy the same files from a newer version, run the tests, and regenerate the examples.
