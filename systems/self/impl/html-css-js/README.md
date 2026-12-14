# Mirror

SELF in plain HTML, CSS and JavaScript. Its stylesheets are written from SELF's definition in [../../](../../README.md) by [tools/generate.mjs](tools/generate.mjs), never by hand, so a value changes in SELF and nowhere else. Its version is the SELF version it implements, in [package.json](package.json) and [DESIGN_SYSTEM_VERSION](DESIGN_SYSTEM_VERSION).

This release has the foundation: tokens, fonts, the page's text and ground, and spacing and layout classes. Components come next.

## Use

Link one file. An app's own styles, written outside any cascade layer, come after SELF's and win over them.

```html
<html lang="en" data-mode="system">
<link rel="stylesheet" href="mirror.css">
```

The package is not published to a registry. An app copies `*.css` and `fonts/`, or depends on this folder by path.

| File | Holds |
|---|---|
| [mirror.css](mirror.css) | The layer order, then the four files below |
| [tokens.css](tokens.css) | Every token as a custom property with its SELF name (`color-bg` is `--color-bg`), typed with `@property` where CSS has a type for it, so a value of the wrong kind is dropped instead of drawn |
| [fonts.css](fonts.css) | `@font-face` for each family and weight SELF's components use, served from [fonts/](fonts), `font-display: optional` |
| [base.css](base.css) | The page's text and ground: `color-text` on `color-bg` in `font-sans` at the density's base size |
| [utilities.css](utilities.css) | Spacing and layout classes |

### Mode and density

Mode and density are scopes. Set either on any element and everything inside follows it:

- `data-mode="light"`, `"dark"`, or `"system"`, which follows the reader's setting. Light by default.
- `data-density="compact"` or `"roomy"`. Compact by default.

A mode scope paints its own ground and sets its text color again, because an inherited color is computed where it is set: without that, text in a dark region would keep the light text color of the page around it. A density scope sets the base size and line height again for the same reason. These are in the lowest layer after the tokens, so any component or app style wins.

### Layers

`self.tokens`, `self.base`, `self.components`, `self.utilities`, in that order. A utility beats a component's own spacing; an app's unlayered CSS beats all of them.

### Spacing and layout

Every class is a multiple of `size-space`, 4px, from the space rule in SELF's `tokens.json`. Only the multiples allowed between components have classes: 0, 1, 2, 3, 4, 6 and 8. The two only a component uses inside itself, 0.5 and 1.5, have none. Padding and gaps follow the writing direction. There are no margin classes: a parent spaces its children.

| Class | Sets |
|---|---|
| `gap-N`, `gap-x-N`, `gap-y-N` | `gap`, `column-gap`, `row-gap` |
| `p-N`, `px-N`, `py-N`, `ps-N`, `pe-N` | `padding`, `padding-inline`, `padding-block`, `padding-inline-start`, `padding-inline-end` |
| `gap-block`, `gap-section` | `gap` by role: `size-space-block`, 16px, between blocks; `size-space-section`, 24px, between sections |
| `stack` | A column |
| `row` | A row whose items share a center |
| `wrap` | Lets a row wrap |
| `grid`, `cols-1` to `cols-6` | A grid of equal columns that never overflow |
| `grow` | An item that takes what the others leave |

```html
<main class="stack gap-section p-8">
  <section class="stack gap-block">
    <div class="grid cols-4 gap-4">…</div>
  </section>
</main>
```

[examples/layout.html](examples/layout.html) lays out a page with these classes, in both modes and densities. Serve this folder and open it.

## Change

Every CSS file here and `DESIGN_SYSTEM_VERSION` are generated. Change SELF, then write them again:

```sh
pnpm install        # once: the Fontsource packages the font files come from
pnpm generate       # node tools/generate.mjs --write
pnpm fonts          # node tools/fonts.mjs, when a family or weight is added
pnpm check          # lists every file that differs from what the generator writes now
pnpm test           # the generator's tests
```

SELF's check, `node systems/self/tools/check.mjs` from the repository's root, runs the same comparison with no install, and fails while a file here is stale or a font file is missing. SELF's `tools/release.mjs` writes this package's version and its generated files with every release.

The font files are copied from Fontsource, each family with its license beside it in `fonts/`: the SIL Open Font License 1.1 for IBM Plex and Lilex, the Ubuntu Font Licence 1.0 for Ubuntu.

## Next

- `components.css`, generated from SELF's component files: each component's resolved looks per variant, size, state and ground, on `[data-scope][data-part]` selectors.
- Behavior with native HTML first (`dialog`, `popover`, checkboxes, radios), and [Zag](https://zagjs.com)'s vanilla adapter for tabs, combobox, menu and slider.
- A Stylelint configuration for app CSS that allows only SELF's tokens for color, type and space.
