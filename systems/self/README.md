# Self

hazylua's design system for their own tools, one of the systems in the `designs` repository ([its README](../../README.md)), kept as plain text so any platform can use it: the rules in markdown, the values and components in JSON. Nothing in the definition depends on a framework or a programming language; the implementations in [impl/](impl) are generated from it.

## Files

| File | Holds |
|---|---|
| [manifest.json](manifest.json) | Everything the system has, by name, with where each is defined: what an agent reads first. Written by `tools/manifest.mjs`, never by hand |
| [STYLES.md](STYLES.md) | What each thing is for and why: axioms, principles, foundations, the composition model, components and patterns. With the tokens, the component and pattern files and `rules.json` it is the specification |
| [rules.json](rules.json) | Every axiom and principle, and every SHOULD and MAY, as data: its level, its scope (universal or Self's own) and how it is verified, by a named check or by a person |
| [palettes.json](palettes.json) | Where every color comes from: the palette generator's config, with each theme's palettes and, for each color token, a palette and a tone per mode |
| [tokens.json](tokens.json) | Every token that does not change with theme, mode or density, in the [W3C Design Tokens format](https://www.designtokens.org/tr/2025.10/format/) |
| [tokens/](tokens) | `themes/`, one file per theme with its colors for both modes (`color-palette-<role>-<mode>`); `light.json` and `dark.json` (every color role, pointing at the theme's color for that mode); `compact.json` and `roomy.json` (the density tokens) |
| [tokens.resolver.json](tokens.resolver.json) | How those files combine, in the [Design Tokens resolver format](https://www.designtokens.org/tr/2025.10/resolver/) |
| [schemas/](schemas) | The shape of every data file, in JSON Schema 2020-12: `components.schema.json` (and the order a look resolves in), `patterns.schema.json`, `interface.schema.json`, `resolved.schema.json`, `manifest.schema.json`, `rules.schema.json`, and `palettes.schema.json`, which the palette generator writes with the tokens |
| [drawings/](drawings) | `room.json`, every line of the Room styling as an outline any platform can fill, written by [tools/room-drawings](../../tools/room-drawings) |
| [components/](components) | One file per component the specification names, from `button.json` to `wordmark.json`, each named for its component |
| [patterns/](patterns) | One file per pattern, from `workbench-frame.json` to `confirmation.json`: regions, layout, states and relations |
| [examples/](examples) | Interfaces written with the system, `<name>.interface.json`: one screen each, as a tree of patterns and components; and beside each, `<name>.resolved.json`, what it resolves to |
| [brand/](brand) | The wordmark's shapes, the wordmark and the app icon as SVG files, and notes on using them |
| [CHANGELOG.md](CHANGELOG.md), [VERSION](VERSION) | What changed in each release, and the current version |
| [../../AGENTS.md](../../AGENTS.md) | How to work in this repository and how apps adopt a system. At the repository's root, shared by every system |
| [tools/examples.mjs](tools/examples.mjs) | The examples the preview page draws for tokens, by name pattern (`size-radius-*`, `color-series-*`), which are sketches for the page only, and how it draws components, with SELF Web's markup and stylesheets. Tooling, not part of the definition |
| [tools/example-reader.mjs](tools/example-reader.mjs) | Reads a component's examples for every drawing of them: which one shows a choice or a state best, and what one leaves unsaid. Tooling, not part of the definition |
| [tools/resolve.mjs](tools/resolve.mjs) | The resolver: an interface to its resolved specification, `node systems/self/tools/resolve.mjs <interface>`, or `--write` for every example. Tooling, not part of the definition |
| [tools/manifest.mjs](tools/manifest.mjs) | Writes `manifest.json` from the definitions, `node systems/self/tools/manifest.mjs --write`. Tooling, not part of the definition |
| [tools/query.mjs](tools/query.mjs) | The questions an agent asks before and while writing an interface, `node systems/self/tools/query.mjs <operation> [<json>]`; see "For agents" below. Tooling, not part of the definition |
| [tools/check.mjs](tools/check.mjs) | The one check, run from the repository's root as `node systems/self/tools/check.mjs`. Its newer messages are in `tools/check-messages.json`. Tooling, not part of the definition |
| [tools/space.mjs](tools/space.mjs) | Reads the space rule in `tokens.json` (the multiples of `size-space` allowed between components and inside one) for the check and the implementations. Tooling, not part of the definition |
| [tools/test/](tools/test) | Tests of the resolver, the manifest and the queries, `node --test systems/self/tools/test/*.test.mjs` |
| [impl/html-css-js/](impl/html-css-js) | SELF Web, Self in plain HTML, CSS and JavaScript: its tokens as custom properties, fonts, the page's text and ground, spacing and layout classes, and every component, written from the definition by its `tools/generate.mjs`. An implementation, not part of the definition |

## Tokens

A token's name is the name `STYLES.md` uses, and starts with the kind of value it holds: `color-`, `size-`, `line-height-`, `opacity-`, `duration-`, `ease-`, `font-` or `shadow-`. So `color-bg`, `color-surface-2`, `size-type-meta`, `line-height-type-meta`, `size-radius-card`. The kind is the token's `$type` in words, so a tool can tell what a token is from its name alone. Every name sits at the top level of its file, with a `$type`, a `$value` and a `$description` that says what it is for.

- **Resolving.** Read `tokens.json`, then one theme file, then one mode file, then one density file; a later file wins. `tokens.resolver.json` says exactly this, with Plum and sky, light and compact as the defaults, so a tool that reads the resolver format needs nothing else.
- **Aliases.** A value written `"{size-rail}"` is the value of the token `size-rail`. The shadow names its color this way (`{color-shadow-pop}`), so it follows the mode, and every color role names the theme's color this way (`color-bg` is `{color-palette-bg-light}` in light).
- **Colors are generated.** `palettes.json` is the definition; the theme files and the aliases in the mode files are what the palette generator writes from it (`node cli.ts --tokens ../../systems/self` in `tools/palette-generator`), and its tests fail when the files and the config disagree. Change a color in `palettes.json`, never in the token files.
- **Values.** Colors are sRGB, with `hex` beside the components for reading; a translucent color has `alpha`. Sizes are `px` or `rem` (type and space scale with the reader's text size), durations `ms`, easing four numbers.
- **What is not a token.** A value the specification derives from tokens stays in the specification: a tone's 12% tint, the hatch, the glow. A token holds a role that several places share; a component's own measurements belong to the component, in its file in `components/`.
- **Themes.** Eight, `plum-and-sky` by default. Every theme has the same roles, so the mode files are the same for all of them. To add one, give it a name, palettes and roles in `palettes.json`, write the tokens, and list its file in `tokens.resolver.json`; the check measures its contrast on every component in both modes.
- **On a platform.** Turn the files into the platform's own form with any tool that reads the format, or read the JSON directly. Keep the names: `color-bg` becomes `--color-bg` in CSS, `color-bg` in a resource dictionary, `ColorBg` where names need a capital. A theme is a choice for the whole tool. Mode and density are scopes a region can change, so a platform that can switch values per region should switch them there, not only for the whole screen.

## Components

A file in `components/` is one component as data any platform can read: its parts (boxes, text, icons, lines and the other components it holds, in reading order), a look per part, its axes (size, variant, tone), its states, its looks on particular grounds, its conditions (touch, a narrow container, reduced motion, forced colors), the inputs it draws from and the rules that derive a choice from them, its messages in the source language, examples, its WAI-ARIA role and its keys. A value is a number (pixels, an opacity from 0 to 1, milliseconds) or a token reference, `{color-accent}`, which follows the mode and density like any alias.

- **Resolving.** A part's look in a variant, size, state and ground is, a later value winning: the base; each axis's chosen value; that value's look on the ground; then each active state, in the order the file lists them, with the chosen values' looks for that state and on that ground. A state can take an earlier state's look first (`as`) and can turn others off (`suppresses`). `schemas/components.schema.json` states this order; `node systems/self/tools/check.mjs --json` prints every resolved look.
- **On a platform.** Resolve the same way and draw what comes out, adding nothing and leaving nothing out. Property names say what they do in any toolkit: `fill`, `foreground`, `padding-inline`, `ring-width`, `width: "hug"`. A `pointer-over` state is hover where there is a pointer, on the part its `on` names or on the whole; `hit-min` is the hit area on a coarse pointer.
- **Placing.** `fill` takes the whole of what the parent gives; `grow` takes what a row's or a column's other parts leave, so a part that shares its row grows rather than fills. A part's `position` says how it lies: among its siblings (`flow`), over its parent without taking space (`overlay`), in view while its region scrolls (`sticky`), in its own layer against the part before it (`anchored`), or over the whole page (`page`, only the root). A holder names a held component's choices, state, words, shown parts and glyph, and nothing else of it.

- **Slots.** A part of type `slot` is where the caller places content of its own: `accepts` lists the components and patterns it takes by name, and `text` (`paragraph` or `line`) where it takes plain text; `max` caps how many. Its look is how plain text in it reads. A slot that is not optional is filled in every use. A component's example fills a slot with `fill`, a list of placed items: a string, or `{ "component": …, "picks": …, "text": …, "fill": … }`, or `{ "pattern": …, "fill": … }`.
- **Per repetition.** An axis with `per` names a repeated part, and each repetition takes its own value from its data, as each row of a Table takes its `tone`. Its looks style only that part and what lies inside it, and a caller never picks it.
- **Relations.** `relations` lists how parts act on each other: `{ "from": "close", "verb": "closes", "to": "self", "on": "press" }`. The verbs are `opens`, `closes`, `controls`, `labels`, `describes`, `updates` and `returns-focus-to`; `self` is the whole component and `opener` whatever opened it.

## Patterns

A file in `patterns/` is one pattern: its `kind` (`frame`, `composition` or `behavior`), the `grounds` it may lie on (required once it has parts), what a behavior `applies-to`, its parts in the same shape as a component's (boxes, text, components, and slots for its regions), a `base` look and `conditions` that lay them out, its `states` (each with a look, the optional parts it shows, and the components it `uses`), its `relations`, and the ids of the `rules` it applies. A pattern's looks place parts on the surfaces and space them on the scale; every other color and every type step comes from the components it holds, and the check measures its own text, slots, icons and lines on each of its grounds. It resolves as a component does: `base`, then each active condition, then its state's look.

## Interfaces

A file in `examples/` named `<name>.interface.json` is one screen: the `system` and `version` it was written against, the resolver `context` it is drawn in, and a `root`, usually a frame pattern, whose slots are filled with placed items as far down as the screen goes. It holds nothing but names, choices, states, inputs and words. The check validates the tree: every item is accepted by the slot it is in, every choice exists, every slot that is not optional is filled, and the version is the current one.

Two lists record what the tree could not do, so a writer, person or agent, never fills a gap by improvising. `deviations` names each SHOULD rule the interface departs from, by its id in `rules.json`, with the reason; the check refuses a MUST, a MAY or an unknown id there. `unsupported` names each requirement left out, with what the system lacks.

## Resolution

`tools/resolve.mjs` turns an interface into its resolved specification, in the stages `STYLES.md` §5 lists, and `examples/<name>.resolved.json` is what it writes for each example in the example's own context. `schemas/resolved.schema.json` gives its shape.

- **What it holds.** The interface's tree, each node with its file, every axis's value (the default, the caller's pick, or what a derive rule set, listed in `derived`), its state, its ground, and every present part's properties at rest. A component a part holds is under `holds`, what a slot holds under `fill`. Plain text in a slot is `{ "text": … }`, read in the slot's look.
- **Every value explained.** A property is `{ value, from }`, with `token` and `via` (the aliases it went through) when it came from a token, `mix` or `alpha` when the specification derived it, `current` when it inherits a foreground, `var` when an axis value set it, and `message` when its words are a catalog message. `from` is the look that set it in the node's file: `base`, `variant primary`, `variant primary on color-surface`, `state pointer-over`.
- **Values.** A color is `#rrggbb`, or `#rrggbbaa` when translucent; a dimension or duration stays `{ value, unit }`; everything else as the token or look writes it.
- **What changes.** Under `states`, each state the node can enter, with only the properties that change; under `conditions`, each condition, its `when` and its changes; under `per`, each per-repetition axis and what each value other than the default changes.
- **Grounds.** The ground under an item is the nearest opaque fill above it; the page is `color-bg`. An item on a ground it does not list is a problem.
- **On a platform.** Draw the resolved file, or resolve the interface the same way. Nothing in it is a value the definitions do not hold or derive.

`node systems/self/tools/resolve.mjs <interface> --mode dark --density roomy` resolves in another context, and the check resolves every example in every mode and density. After changing a definition, run `node systems/self/tools/resolve.mjs --write` and review how the resolved files change: that diff is what the change does to real screens.

## For agents

`manifest.json` is the entry point: the contexts, every token by kind with its meaning, every component with its axes, values, states, grounds and slots, every pattern with its kind, purpose and regions, the rules by id and level, the schemas and the examples. It repeats what the files hold, so `tools/manifest.mjs --write` writes it and the check fails when it is stale.

`tools/query.mjs` answers the rest, from the files as they are when it runs: `get_manifest`, `get_component`, `get_pattern`, `find_patterns` (patterns sharing words with a requirement), `list_tokens` (meaning and value in a context), `get_rules` (with each rule's sentence from `STYLES.md`), `validate_interface` (the whole check, on a copy of the system with the interface added as an example), `resolve_interface` (with `at`, a JSON Pointer, to explain one value) and `read_file`. `--list` gives each one's input as JSON Schema. The workflow and the contract are in the repository's README, "Generating interfaces with AI".

## Implementations

An implementation translates `STYLES.md` and these tokens, and may not change them. One that belongs to an app lives in that app; one any app can use lives in [impl/](impl), a package per platform:

- **[impl/html-css-js/](impl/html-css-js), SELF Web:** plain HTML and CSS, with JavaScript for the components that need behavior. Its stylesheets are written from the definition by `impl/html-css-js/tools/generate.mjs`, never by hand. Each release is served on hazylua.dev at `/designs/systems/self/impl/html-css-js/` and published to GitHub's npm registry as `@hazylua/self-web`; see [its README](impl/html-css-js/README.md).

An implementation in `impl/` keeps Self's version in its `package.json` and its `DESIGN_SYSTEM_VERSION`, and has a `tools/generate.mjs` that exports `generatedProblems(root, dir)`: the check calls it, and fails on any file that differs from what the generator writes now. The definition never imports from `impl/`.

The reference implementation in CSS, React and plain HTML that this repository held up to version 8.0.0 is still in its history, from before the files were in `systems/self/`: `git show v8.0.0:styles/components.css`, or `git switch --detach v8.0.0`.

## Rules

`rules.json` holds one entry per rule of `STYLES.md`: an `id` that never changes, so an app can cite it when it records why it departs from a SHOULD; its `level` (must, should, may); its `scope`, `universal` for what holds for any interface built this way and `self` for Self's own style; and `verified`, the checks that verify it by name, `review` where a person runs its Test, or both. Its words stay in `STYLES.md`, which `quote` locates. `schemas/rules.schema.json` gives its shape. `node systems/self/tools/check.mjs --json` lists the checks by name.

## Checking

`node systems/self/tools/check.mjs`, run from the repository's root (Node 20 or later, no dependencies), checks the token files against the format and each other, the contrast pairs and color-blind separation `STYLES.md` asks for in each mode, every component (its shape, the tokens and components it names, every look resolved, what an axis keeps, spacing on the scale, that a part sharing a row grows rather than fills, that every example gives the words, glyphs and values its drawing shows, that layers are placed where they can be, and the contrast of every text, icon and line), that the values `STYLES.md` states equal the tokens, that `palettes.json` has the shape `schemas/palettes.schema.json` gives and every color role points at the palette tone it names, that `rules.json` gives every axiom, principle, SHOULD and MAY in `STYLES.md` a level, a scope and a way to verify it, naming only checks it runs, that every pattern and interface has its schema's shape and places in each slot only what the slot accepts, that each pattern's colors pass on each of its grounds and the components it holds lie on grounds they list, that every interface resolves in every mode and density with every item on a ground it lists and every color passing, that each committed resolved file is what the resolver writes now, that each interface's deviations name SHOULD rules and its unsupported requirements give reasons, that `manifest.json` is what `tools/manifest.mjs` writes now, that the space rule lists multiples a component and a pattern can use and each named space (`size-space-block`, `size-space-section`) is one of them, that each implementation in `impl/` is what its generator writes now with every font file it names, and that the version agrees everywhere. With an app's folder, `node systems/self/tools/check.mjs <app-folder>`, it also prints every release newer than the one the app follows. With `--json` it prints the resolved tokens, the contrast pairs and the results as JSON, which `tools/preview.mjs` at the repository's root draws as a page.

## Releasing

`node systems/self/tools/stated-values.mjs --write` writes the tokens' values where `STYLES.md` states them (the color table, the type table, the named sizes, durations and opacities, and the card radius per density), so a changed value takes its prose along; without `--write` it lists the statements that differ. The check's parity section finds the statements the same way.

`node systems/self/tools/release.mjs <version> < entry.md` writes a release: the version in `VERSION`, in `tokens.json` and in every interface, the entry under `## [<version>] - <date>` at the top of `CHANGELOG.md`, the stated values, the resolved interfaces, the manifest, and each implementation's version and generated files; then it runs the check and exits with its code. It never commits.
