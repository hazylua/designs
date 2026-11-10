# Implementation guidance

How the [specification](../STYLES.md) translates into technology. This document may choose how, never what: anything it cannot express goes back to the specification, with a design rationale. Modern CSS and Tailwind are the primary targets.

## Files

| File | Holds |
|---|---|
| `VERSION`, `CHANGELOG.md`, `check-version.mjs` | The version, what changed, and the check that they agree |
| `tokens.css` | Every token in plain CSS, one declaration each, unlayered; imports the themes |
| `themes/<name>.css` | One theme: every color, one `light-dark()` declaration each. `_template.css` holds the steps to add one |
| `themes/check.mjs` | Contrast and color-blind separation for every theme |
| `components.css` | The base layer (the only reset) and the look of every component, in cascade layers |
| `tailwind.css` | Maps tokens to Tailwind's theme; nothing else |
| `common/chart.js`, `common/icons.js`, `common/status-area.js`, `common/tones.js`, `i18n/` | Plain modules with no UI framework. Text lives in `i18n/messages.js` |
| `react/components.jsx` | Thin wrappers that put attributes on those elements |
| `scenarios/` | Whole screens to start from. `workbench.jsx`: live data, DevOps, infrastructure, market, a decision over dense numbers. `reading.jsx`: a chat with meta-information |
| `pages/` | Reference pages in plain HTML, and `live-socket.js` for the one region that needs script |
| `brand/` | The standalone wordmark and its notes |
| `checks/` | Catalog parity, source lint, and parity between the specification's token values and `tokens.css` and the theme. Keep this last check small: tokens only, plus a bare type size in the specification |
| `CHANGELOG.md`, `DIFFERENCES.md` | History; not normative |

`/charts`, at the repository root, is out of scope and does not follow this system.

## Modern CSS

This is the primary target, and it needs no build step.

- **Tokens** are custom properties with the specification's names: `--surface`, `--type-small`, `--radius-card`. `--space` is one unit, used as `calc(var(--space) * 3)`. Never derive a token on `:root` from a token a scope changes: it stays stale.
- **Theme** is `data-theme` on the root. `neutral`, the only theme, also applies when it is absent.
- **Mode** is `color-scheme`. Each color is `--bg: light-dark(#f1f1f1, #0b0b0b)`.
- **Mode and dark band** are one scope, on the root or any region; absent, the system decides:
  ```css
  [data-mode="light"] { color-scheme: light; color: var(--text); }
  [data-mode="dark"] { color-scheme: dark; color: var(--text); }
  ```
- **Shadows in a band.** A shadow's color is a registered property, `@property --edge-color { syntax: "<color>"; inherits: true; initial-value: transparent; }`, declared on `:root` with `light-dark()`. It resolves there and inherits, so a dark band on a light page keeps the light percentage. `--pop-color` does the same.
- **Density** is a scope, in `tokens.css`, unlayered, with a line-height token for every type step:
  ```css
  [data-density="compact"] { --type-base: var(--type-body); --type-base-lh: var(--type-body-lh); --radius-card: 4px; --rail-edge: var(--rail); --rail-edge-mix: 100%; --rail-bar: 0px; --notice-start: 12px; }
  [data-density="roomy"] { --type-base: var(--type-prose); --type-base-lh: var(--type-prose-lh); --radius-card: 8px; --rail-edge: 1px; --rail-edge-mix: 0%; --rail-bar: var(--rail); --notice-start: 32px; }
  [data-density] { font-size: var(--type-base); }
  ```
- **Layers** order the cascade: base, then components, so anything a caller adds later for placement wins.
- **Tone** is a color and a tint. `[data-tone] { --tone-tint: color-mix(in srgb, var(--tone) 12%, transparent); }`, each tone sets `--tone`, and `[data-tone="neutral"] { --tone: var(--text-muted); --tone-tint: var(--surface-2); --tone-rail: var(--border-strong); }`. Every toned component has a `:not([data-tone])` default of neutral, because `--tone` inherits.
- **Variants and sizes** are attributes that set variables: `.button[data-variant="primary"] { --btn-bg: var(--accent); }`, and `data-size`. A component's classes are its public interface for plain HTML; the reference pages use them with no script.
- **State** uses native and ARIA states: `:hover`, `:focus-visible`, `:active`, `:disabled`, `[aria-current]`, `[aria-invalid]`, `[aria-busy]`, `[aria-sort]`, plus `data-tone`, `data-stale`, `data-dimmed`, `data-glow`.
- **Focus** is one base rule on `:focus-visible`, plus `:has(input:focus-visible)`, or the part that is the input, for a control made of parts.
- **Hit area** is one rule on a `position: relative` host: under `@media (pointer: coarse)`, an `::after` with `inset: min(0px, calc((100% - var(--target-min)) / 2))`. `::after` is reserved for it, so the wave border uses `::before`. A scrolling row adds 6px of `padding-block` with a matching negative margin. A scrolling table wrapper sets `overflow-y: hidden`. Text controls cannot hold a pseudo-element, so they take `min-block-size: var(--target-min)`. Under the same query, a button in a row with a text control stretches to it, and a row of icon buttons has a 12px gap.
- **No line height outside paragraphs** is `line-height: 1` on `body`, with `p` and the paragraph components (`.notice`, `.description`, `.message-*`, and so on) setting `--type-*-lh`. It is 1 and not a literal 0, because at 0 any box whose height comes from its text collapses, and a label that wraps prints its lines on top of each other. At 1 the line adds no space, and a text in a centered box sits exactly where it would at 0. A container that gives text its space uses a fixed or minimum height with `align-items: center`. Stacked text uses `gap`.
- **Nothing shifts.** Reserve with `visibility: hidden` (`.reserved`), a minimum size or a stacked grid (`.swap`, for a label with several forms), never `display: none` on something that comes back. Cover with `Veil`. Scrolling regions set `scrollbar-gutter: stable`. A control that exists only without script goes in `<noscript>`, so hydration removes nothing. `PerformanceObserver` with the `layout-shift` type measures it: a screen should report zero outside what the reader opened.
- **Scrollbar** is one base rule in `components.css` on `::-webkit-scrollbar` and its parts, for every element and the page. Chromium ignores those parts on any element that sets `scrollbar-width` or `scrollbar-color`, so nothing else may set them (`npm test` checks); Firefox gets `scrollbar-width: thin` and `scrollbar-color` instead, behind `@supports not selector(::-webkit-scrollbar)`.
- **Layout** uses logical properties only, `@container (min-width: 32rem)` and `@media (min-width: 64rem)`. A card with `overflow: hidden` in a grid with automatic rows shrinks and clips its end: set `grid-auto-rows: max-content` on the grid.
- **Icons** are inline SVG, with path data in `common/icons.js`, rendered with `currentColor`.
- **Charts** are plain SVG from `common/chart.js`. Series color comes from `data-series` (`1` to `6`), and the number stays with the entity. `themes/check.mjs` validates a palette; never pick a series color by eye.
- **Nesting** is allowed inside components. Keep selectors at low specificity with `:where()` where a caller may need to override.

### Native elements first

| Need | Use |
|---|---|
| Popover, drawer | `popover` and `popovertarget`; `margin: auto` centers one |
| Popover beside its button | Anchor positioning as an enhancement; centered where unsupported |
| Dialog | `<dialog>`. Without script, a link to its own page; script upgrades the link |
| Disclosure, table twin, header menu | `<details>` |
| Collapsing table group | A checkbox and `:has()` on the `<tbody>`, with a catalog name stating the action |
| Filter, threshold, what-if | A GET form, with submit buttons |
| Empty composer | `:invalid` on a required input, through `:has()` |
| Slider, switch, upload | `type="range"`, `type="checkbox" role="switch"`, `type="file"` |
| Script-required notice | `<noscript>` with `role="note"` inside `.work-area` |
| Mono run | `<span dir="ltr">` with `unicode-bidi: isolate` |
| Cap-height chip labels | `text-box: trim-both cap alphabetic`, where supported |
| Closing a StatusArea | A form around the close button; `common/status-area.js` wipes in place when script runs |

The browser floor is Baseline January 2025. Below it, `light-dark()` or `popover` fails: pages stay legible and unstyled, with tone carried by words.

### Baseline on the web

On the web, the enhancement is script: test every screen with scripting disabled.

- Send real content in the first response, server-rendered or pre-rendered, in the user's locale, with `lang`, `dir`, `data-theme` and `data-mode` already set. The catalog is used on the server or at build time.
- Forms have a working `action` and `method`; script enhances them with `fetch` and never replaces them.
- Theme, mode and language pickers are forms that set a cookie the server reads.

### Forced colors

Check every screen under `forced-colors: active`. Tints and shadows vanish; hairlines, rails drawn as borders and words must remain. The platform also makes transparent borders visible, so a transparent rail or underline must be hidden, and any fill that carries meaning must be restored.

`components.css` ends with the rules that do this. Add a rule there for any new fill that carries meaning.

## Tailwind

A convenience for layout, not a requirement of the system. Component looks live in `components.css`, so Tailwind has no second copy of them. Import it without Preflight, so the base layer is the only reset and plain pages render the same:

```css
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);
@import "<path>/tokens.css";
@import "<path>/components.css";
@import "<path>/tailwind.css";
```

| Tailwind namespace | Maps to | Utility |
|---|---|---|
| `--color-*` | Each color token; `--color-*: initial` removes the default palette | `bg-surface`, `border-border` |
| `--color-fg`, `--color-muted`, `--color-accent-fg` | `--text`, `--text-muted`, `--accent-contrast`, because `text-text` reads badly. These aliases are the one exception to "a token has one name" | `text-fg`, `text-muted` |
| `--text-*` | `--type-*`, with no line height, so the utility sets only the size | `text-small` |
| `--spacing` | `--space` | `p-3`, `gap-4` |
| `--radius-*` | Radius tokens; defaults reset | `rounded-card` |
| `--shadow-*` | Shadow tokens. Reset the defaults, and `--inset-shadow-*`, `--drop-shadow-*` and `--text-shadow-*` too | `shadow-edge` |
| `--font-*` | Font tokens | `font-mono` |
| `--default-transition-duration` | `--duration-fast` | `transition` |
| `--breakpoint-lg`, `--container-lg` | Tailwind's defaults already equal 64rem and 32rem; use no other | `lg:`, `@lg:` |

- Use `@theme inline`, so utilities read the variable at use and follow mode and density scopes. Verified on Tailwind 4.3.3 over `light-dark()`, including `bg-surface/50`.
- Use logical utilities only: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `border-e`. Use `rtl:` only to mirror directional icons.
- Use utilities for placement in an app: grid, gaps, width, margins. A different look is a variant in `components.css`, never a utility override.
- Utilities win over components because Tailwind's `utilities` layer comes after `components`.

## React

`AGENTS.md` keeps React as the choice for JavaScript frontends. It is the enhancement layer, and a component is a thin wrapper:

- One element, own props pulled out, the rest spread, the caller's `className` last. Variant, size and tone become attributes. `cx()` joins classes, with no dependency.
- `href` switches `Button` to the one `Link`, which is where an app connects its router.
- Text comes through the i18n wrapper. A catalog message marks data with `<m>` and renders with `rich()`, or with `runs()` where a plain module draws it (`StatusArea`). Plural keys use CLDR suffixes (`key_one`, `key_other`, and `key_zero`, `key_two`, `key_few`, `key_many` where a language needs them).
- Copy the wrappers into an app. `tokens.css` and `components.css` are shared, pinned by version tag.
- Hover and focus stay native, so nothing needs a state library. This is the recorded deviation from Catalyst, whose structure these wrappers follow: Catalyst takes its state attributes from a script library, and the baseline cannot depend on that.

## Other technologies

Not every concept maps one to one. Keep the intent and use what the platform offers.

| Concept | CSS Modules or CSS-in-JS | Another UI framework | Native or desktop |
|---|---|---|---|
| Tokens | Import `tokens.css`; read the variables | Same | Copy the specification's tables into the platform's theme resources |
| Mode | `color-scheme`, as above | Same | The platform's appearance API; light and dark resources replace `light-dark()` |
| Component look | Port `components.css` selectors, keeping attributes | Use `components.css` as it is; rewrite only the thin wrappers | Rebuild from the component specifications |
| Baseline | Server or build rendering | Server or build rendering | Works before the enhancement loads, offline and with no optional service |
| Direction | Logical properties | Same | Leading and trailing layout attributes |
| Hit area | Pseudo-element or padding | Same | The platform's minimum target, at least 40 points |
| Mono run | `dir="ltr"`, isolate | Same | Force left-to-right on the text run |
| Hard shadow | Zero-blur `box-shadow` | Same | A 2px rule, if blur-free shadows are not available |
| i18n | i18next behind the wrapper | Rewrite only the binding | Platform string resources with CLDR plurals |
| Charts | `chart.js` geometry | Same | Port the geometry; the marks and rules stay |

## Reference pages and the artifact

- The reference pages load `tokens.css` and `components.css` and retype nothing.
- The artifact's `bundle.css` is the built CSS: `tokens.css`, `components.css` and the utilities the scenarios use, plus a generated block that maps its two themes and the mode scope to the theme's values, because its format rejects `light-dark()`. Its `tokens.json` is generated from the same files. Its `bundle.js` is a compiled build of `react/components.jsx` and the scenarios, for React 18.
- `AGENTS.md`'s versioning rule still applies: bump `VERSION`, `--ds-version` and the changelog together, republish, tag.

## Not built yet

These rules are in the specification with no implementation in `/styles`: dialog, sidebar and its drawer, the layer wipe, the table total row, the reveal button, and the chat states "Replying…", Stop, history placeholders and empty-conversation suggestions. Build each one when an app needs it, then remove it from this list.

## Influences (not normative)

The balance of sobriety and discreet accents looks to the Tailwind CSS website. Component structure follows Catalyst's conventions, not its look.
