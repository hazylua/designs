# SELF Web

SELF in plain HTML, CSS and JavaScript. Its stylesheets are written from SELF's definition in [../../](../../README.md) by [tools/generate.mjs](tools/generate.mjs), never by hand, so a value changes in SELF and nowhere else. Its version is the SELF version it implements, in [package.json](package.json) and [DESIGN_SYSTEM_VERSION](DESIGN_SYSTEM_VERSION).

It draws SELF's tokens, fonts, the page's text and ground, spacing and layout classes, and every component, as still looks: nothing behaves yet (see [Not drawn yet](#not-drawn-yet)).

## Use

Link one file. An app's own styles, written outside any cascade layer, come after SELF's and win over them.

```html
<html lang="en" data-mode="system">
<link rel="stylesheet" href="self-web.css">
```

`self-web.css` loads the other five files with `@import`. `pnpm build` writes them as one minified file, `dist/self-web.min.css`, with `dist/fonts/` beside it, for a page to link instead. An app gets the files one of three ways:

- **Link them from hazylua.dev.** [hazylua.dev/designs/systems/self/impl/html-css-js/](https://hazylua.dev/designs/systems/self/impl/html-css-js/) lists them. `…/html-css-js/self-web.min.css` is the current release and changes with each one; `…/html-css-js/<version>/self-web.min.css` holds one release, never changes, and is cached for good. Any site may load the fonts beside them, which a browser fetches with CORS. The site's deploy builds each release from its tag ([tools/cloudflare/self-web.mjs](../../../../tools/cloudflare/self-web.mjs)), so the files go live when a release reaches main.
- **Install the package** `@hazylua/self-web` from GitHub's npm registry, below.
- **Copy them,** `*.css` and `fonts/` or `dist/`, or depend on this folder by path.

### The package

Each release is published to GitHub's npm registry as `@hazylua/self-web`, at SELF's version, by the Publish SELF Web workflow ([.github/workflows/publish-self-web.yml](../../../../.github/workflows/publish-self-web.yml)) when the version reaches main. It carries `self-web.css` and the five files it loads, `fonts/`, `themes.css`, `drawings.css`, `dist/self-web.min.css` with its fonts, `dist/themes.min.css`, `dist/drawings.min.css`, and the repository's two licenses. `@hazylua/self-web` is `self-web.css`, for a bundler that follows `@import`; every file is exported by its name, and `@hazylua/self-web/self-web.min.css` is the bundle.

The package takes this repository's visibility, so it is private, and GitHub's registry asks for a token even to install a public package. In the app, an `.npmrc` sends the scope to GitHub with a token from the environment:

```ini
@hazylua:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

On a machine, `NODE_AUTH_TOKEN` is a personal access token (classic) with `read:packages`, from an account that can read this repository; then `pnpm add @hazylua/self-web`. In another repository's GitHub Actions, the workflow's own `GITHUB_TOKEN` reads it once that repository is added under Manage Actions access in the package's settings and the job has `permissions: packages: read`.

`pnpm pack` and `pnpm publish` run [tools/prepack.mjs](tools/prepack.mjs) first: it builds `dist/` and copies `LICENSE` and `LICENSE-CONTENT` in from the repository's root.

| File | Holds |
|---|---|
| [self-web.css](self-web.css) | The layer order, then the five files below |
| [tokens.css](tokens.css) | Every token as a custom property with its SELF name (`color-bg` is `--color-bg`), typed with `@property` where CSS has a type for it, so a value of the wrong kind is dropped instead of drawn |
| [themes.css](themes.css) | The colors of every theme, for a page that offers or uses one other than the default. `self-web.css` does not load it |
| [fonts.css](fonts.css) | `@font-face` for each family and weight SELF's components use, served from [fonts/](fonts), `font-display: optional` |
| [fonts-preload.html](fonts-preload.html) | A `<link rel="preload">` per face in the latin subset, to put in a page's `<head>` so a cold visit has every face by first paint and `font-display: optional` never skips one. Its paths are relative to this folder; rewrite the prefix where the fonts are served from elsewhere |
| [base.css](base.css) | The page's text and ground: `color-text` on `color-bg` in `font-sans` at the density's base size |
| [components.css](components.css) | Every component in SELF, core and extensions, on the markup below |
| [utilities.css](utilities.css) | Spacing and layout classes |
| [drawings.css](drawings.css) | The four drawings under the places of an Index sidebar, 180 KB. `self-web.css` does not load it: link it after, only on a page with that sidebar |
| [wordmark.js](wordmark.js) | The wordmark's drawing for any address, below, under the license in [wordmark-LICENSE.txt](wordmark-LICENSE.txt) |

### The wordmark

The wordmark is SVG, a different one for each tool's address. `wordmark.js` is a module with no dependencies that composes it, in a browser, a build or a server:

```js
import { composeWordmark, wordmarkMarkup } from "@hazylua/self-web/wordmark.js";

link.innerHTML = wordmarkMarkup("://finances");
```

`wordmarkMarkup` returns what goes inside the wordmark's container: the drawing, hidden from assistive technology, and the address in words, hidden from sight. `composeWordmark` returns the same drawing as data, `{ viewBox, shapes: [{ part, d }] }`, for an app that writes its own elements; each shape is a `<path data-scope="wordmark" data-part="<part>" fill="currentColor">`, and `components.css` colors it. `wordmark.d.ts` beside it has the types for TypeScript. Both throw on an address that is not `hazylua://` or `://` and a name in lowercase letters, digits and single hyphens.

### The tool's icon

At the head of a sidebar the tool's icon stands across from the wordmark. Take the two paths from your own icon file, the pebble and the drawing on it:

```html
<div data-scope="tool-icon" data-part="container" aria-hidden="true">
  <svg data-scope="tool-icon" data-part="mark" viewBox="1 1 46 46" aria-hidden="true">
    <path data-scope="tool-icon" data-part="ground" fill="currentColor" d="…" />
    <path data-scope="tool-icon" data-part="figure" fill="currentColor" d="…" />
  </svg>
</div>
```

### The hand-drawn lines

The Room's lines are in `components.css` as masks over a colored box, so they take the theme's colors. A component's markup draws them once it has the parts for them:

- **A sidebar's edge, shadow and divider.** Put `divider` last in the sidebar's head, and `shadow` and `edge` last in its container:

```html
<nav data-scope="sidebar" data-part="container" data-look="list">
  <div data-scope="sidebar" data-part="panel">
    <div data-scope="sidebar" data-part="head">
      …
      <div data-scope="sidebar" data-part="divider" aria-hidden="true"></div>
    </div>
    …
  </div>
  <div data-scope="sidebar" data-part="shadow" aria-hidden="true"></div>
  <div data-scope="sidebar" data-part="edge" aria-hidden="true"></div>
</nav>
```

- **The focus box.** It is the focused part's `::before`, so leave that pseudo-element to SELF. The five boxes go in turn to the children of one parent, by their position in it. An element alone in its parent takes its parent's turn. An element inside a parent that clips it loses the strokes past the edge. Forced colors show an outline instead, and so does an `input`, `select` or `textarea` that holds its own ring.
- **A Pull chain** is a `button` with `role="switch"`, placed at the top edge of a part that reaches the page's own. The press and the spring are CSS. The pull takes 110ms, longer than a quick click. So the page's script changes the mode on `click`, sets `data-pulled`, and removes it once the chain has been down for 110ms. For a key or a tap, count from the next paint, since a whole page changing its colors can hold it back:

  ```html
  <button type="button" role="switch" aria-checked="true" aria-label="Dark mode" data-scope="pull-chain" data-part="container" data-on="on" data-end="insulator">
    <span data-scope="pull-chain" data-part="opening" aria-hidden="true"><span data-scope="pull-chain" data-part="hanging"><span data-scope="pull-chain" data-part="beads"></span><span data-scope="pull-chain" data-part="end"><span data-scope="pull-chain" data-part="piece"></span><span data-scope="pull-chain" data-part="drop"></span></span><span data-scope="pull-chain" data-part="cord"></span></span></span>
    <span data-scope="pull-chain" data-part="grip" aria-hidden="true"></span>
  </button>
  ```

  Only the insulator has a `drop`. A bell or a ball has just its `piece`, and a tassel has `thread-1` to `thread-5` after it.

- **An Index sidebar's drawing** needs `drawings.css`, linked after SELF's own file, and only on a page that shows one. Without it the places are drawn and the lines aren't. `data-drawing` on the sidebar's container picks one of the four; a Drawing button's script changes that value and its own, and keeps the reader's choice.

### Theme

SELF's default colors, Plum and sky, are in `self-web.css`. To offer the others, link `themes.css` after it and set one on the page's root:

```html
<html lang="en" data-theme="walnut-and-sky" data-mode="system">
<link rel="stylesheet" href="self-web.css">
<link rel="stylesheet" href="themes.css">
```

The values are `plum-and-sky`, `walnut-and-sky`, `moss-and-lilac`, `walnut-and-charcoal`, `walnut-and-periwinkle`, `walnut-and-denim`, `black-and-sky` and `midnight-and-mist`. A theme states its colors for both modes and the mode scope picks between them, so on any element but the root, `data-theme` needs a `data-mode` beside it. The three colors of a Palette swatch are the same in both modes and need none: `data-theme` on a swatch draws that theme's sample in a page of any other. To use one theme and offer no choice, set it the same way. The bundle's own copy is `dist/themes.min.css`.

### Mode and density

Mode and density are scopes. Set either on any element and everything inside follows it:

- `data-mode="light"`, `"dark"`, or `"system"`, which follows the reader's setting. Light by default.
- `data-density="compact"` or `"roomy"`. Compact by default.

A mode scope paints its own ground and sets its text color again, because an inherited color is computed where it is set: without that, text in a dark region would keep the light text color of the page around it. A density scope sets the base size and line height again for the same reason, except on the root element: rem is measured from the root's font size, so a size in rem set there would depend on itself. On `<html>`, body takes the size. These are in the lowest layer after the tokens, so any component or app style wins.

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

## Components

[examples/components.html](examples/components.html) shows every component with its examples, each value of each axis and each state, in both modes and densities. Serve this folder and open it.

### Markup

Each component is a tree of elements, one per part of its anatomy in SELF's file. [tools/markup.mjs](tools/markup.mjs) writes it for one use and is the reference for its shape; an app writes the same by hand or from a template.

```html
<div data-scope="panel" data-part="container" data-tone="accent" role="region">
  <div data-scope="panel" data-part="head">
    <span data-scope="panel" data-part="title">Requests</span>
    <div data-scope="panel" data-part="actions">
      <div data-scope="chip" data-part="container" data-tone="accent" data-held="panel.state">
        <span data-scope="chip" data-part="label">Live</span>
      </div>
      <button data-scope="button" data-part="container" data-variant="secondary" data-size="sm" data-held="panel.action" type="button">
        <span data-scope="button" data-part="label">Export</span>
      </button>
    </div>
  </div>
  <div data-scope="panel" data-part="body">
    <div data-scope="panel" data-part="content">…</div>
  </div>
</div>
```

- Every part has `data-scope="<component>"` and `data-part="<part>"`.
- The outermost part has each axis value as `data-<axis>="<value>"`. A value left out is the axis's default.
- A part that repeats with an axis of its own, such as a table's row and its `tone`, has that value itself.
- Every number input is a custom property of the same name on the outermost part: `style="--value: 0.62"` places a Slider's thumb and fills a Meter.
- A list that sets a count of columns is written as its length, `--<list>-count`: a Table's `style="--columns-count: 2"` gives it two value columns, and its header and every row (a group's and the total's too) lay their lead, name, cells and end in the grid's columns (CSS subgrid).
- A part that repeats is one element per item, each with its own words: `tools/markup.mjs` writes them from a list input, where an item is the words of the part, or an object giving the words of each part in it, what is placed in each slot in it (a list of uses and words), the glyph of each icon in it, the lists of what repeats inside it and its own axis values.
- A held component, a part whose type is `component`, is that component's own outermost part with `data-held="<holder>.<part>"`, which places it in its holder.
- Inside a button or a link every part is a `span`, a held button too: only phrasing content is allowed there.

### States

A state is real when its trigger is. `data-<state>` on the same element makes any state real, for a still page like the gallery.

| Trigger | Real while |
|---|---|
| pointer over | `:hover` |
| pointer down | `:active` |
| focus shown | `:focus-visible`, on the part or on an element inside it |
| declared | the WAI-ARIA state it exposes: `aria-pressed`, `aria-current`, `aria-busy`, `aria-disabled` or `:disabled`, `aria-expanded`, `aria-invalid`, on the part or on its own part inside it |

A state that turns another off (`suppresses`) is checked first, so a disabled button shows no hover.

### Grounds and conditions

A component whose look changes with what it lies on reads the ground from `--self-ground`. Body and every mode scope set it to `color-bg`; a component's box whose fill is a ground sets it for what it holds. The look on a ground is a container style query, so a component changes where it is placed, with no attribute.

Conditions are media queries (pointer, reduced motion and transparency, forced colors, window width), a container query on the component's outermost part for its own width, and `:dir()` for the writing direction. Under reduced motion nothing loops.

### How the rules are written

The rules follow the order a look resolves in: the base, each axis value, each look on a ground, each condition, then each state. Every rule has no specificity (`:where()`), so the later look wins, as it does in SELF's resolver, and any app style outside the layers wins over all of them. A property that an axis value, state, ground or condition changes is a custom property, `--<component>-<part>-<property>`, declared on the outermost part, so a component inside another of its kind, a submenu, draws from its own values. A side's own border or padding is read before the border's or the padding's, whichever look gives which.

`pnpm test:browser` checks all of it in Chromium: for every component, every axis value and pair of values, every state and pair of states, every condition and every ground, each part's computed style, and where it places what it holds, equals its resolved look written inline on the same markup.

### Not drawn yet

- Behavior. Nothing opens, closes or moves by itself: menus, the popover, the dialog, a drawer other than the workbench frame's, tabs and the slider need a script, and an app sets the states and ARIA attributes itself.
- A submenu beside its menu. SELF states where it goes only in words, so SELF Web draws it below its opener, inside its menu's layer, which clips it.
- `enter` (how a box arrives) and `reserve` (the room text keeps for its longest value). The generator stops at any other look property it does not draw.
- `derive` rules, which choose an axis value from a component's inputs (a meter's tone from its value): the app chooses the value and writes the attribute.
- Lines in charts and sparks are SVG drawn by the markup from the values it is given, so an axis value that changes a line's stroke does not change a line already drawn.

## Frames

`components.css` draws every pattern with parts as it draws a component: its parts by `data-scope="<pattern>"` and `data-part="<part>"`, and each component it holds with `data-held="<pattern>.<part>"`. A frame is a whole screen, and some of what makes it one is not a look yet; [tools/frames.mjs](tools/frames.mjs) writes that, by pattern, after every component: the window's height, a phone's safe areas, a stable scrollbar gutter, the parts shown on one side of the window cut only (the Drawer's close button, the phone's bar, the Tab bar), the Sidebar as a Drawer (a native popover, so it opens and closes with no script), the Tab bar fixed to the bottom edge, sign in's full-width submit button, and the sign in prompt's window height and safe areas.

The workbench frame:

```html
<html lang="en" data-mode="system" data-density="compact">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<body>
<div data-scope="workbench-frame" data-part="frame">
  <!-- A Sidebar, look list: the wordmark, the tool's icon and the Drawer's close button in its head-content, the places, the foot -->
  <div data-scope="sidebar" data-part="container" data-look="list" data-held="workbench-frame.sidebar" id="sidebar" popover>
    …
    <button data-scope="button" data-part="container" data-variant="icon" type="button" popovertarget="sidebar" popovertargetaction="hide" aria-label="Close">…</button>
    …
  </div>
  <header data-scope="workbench-frame" data-part="phone-bar">
    <a data-scope="wordmark" data-part="container" data-size="title" data-held="workbench-frame.phone-wordmark" href="/">…</a>
    <div data-scope="workbench-frame" data-part="phone-end"><!-- Dot, Sync now --></div>
  </header>
  <main data-scope="workbench-frame" data-part="main">
    <div data-scope="page" data-part="container">
      <div data-scope="page" data-part="head">
        <div data-scope="page" data-part="heading">
          <h1 data-scope="page" data-part="title">Overview</h1>
          <p data-scope="page" data-part="description">December 2026</p>
        </div>
        <div data-scope="page" data-part="actions"><!-- Buttons --></div>
      </div>
      <div data-scope="page" data-part="lead"><!-- A Notice, the filters or Tabs, when there are any --></div>
      <div data-scope="page" data-part="sheet"><!-- Sections, or one Table --></div>
      <!-- With data-look="panels" on the page, <div data-scope="page" data-part="stack"> and Panels in it instead -->
    </div>
  </main>
  <nav data-scope="tab-bar" data-part="container" data-held="workbench-frame.tab-bar">
    <div data-scope="tab-bar" data-part="items">
      <!-- Tab bar items; the last opens the Sidebar -->
      <button data-scope="tab-bar-item" data-part="container" type="button" popovertarget="sidebar">…</button>
    </div>
  </nav>
</div>
```

Sign in:

```html
<main data-scope="sign-in" data-part="screen">
  <div data-scope="sign-in" data-part="card" data-surface="sheet">
    <div data-scope="sign-in" data-part="sides">
      <div data-scope="sign-in" data-part="identity">
        <h1><a data-scope="wordmark" data-part="container" data-size="display" data-held="sign-in.wordmark" href="/">…</a></h1>
      </div>
      <form data-scope="sign-in" data-part="ask" method="post">
        <div data-scope="sign-in" data-part="fields"><!-- Fields --></div>
        <!-- a Notice with data-held="sign-in.failure" when the last try failed -->
        <button data-scope="button" data-part="container" data-variant="primary" data-held="sign-in.action" type="submit">…</button>
      </form>
    </div>
  </div>
</main>
```

Sign in prompt:

```html
<div data-scope="sign-in-prompt" data-part="screen">
  <main data-scope="sign-in-prompt" data-part="column">
    <a data-scope="wordmark" data-part="container" data-size="display" data-held="sign-in-prompt.wordmark" href="/">…</a>
    <form data-scope="sign-in-prompt" data-part="ask" method="post">
      <div data-scope="sign-in-prompt" data-part="command">
        <svg data-scope="sign-in-prompt" data-part="command-mark" aria-hidden="true">…</svg>
        <h1 data-scope="sign-in-prompt" data-part="command-text">unlock finances</h1>
      </div>
      <div data-scope="prompt" data-part="container" data-held="sign-in-prompt.prompt">
        <svg data-scope="prompt" data-part="mark" aria-hidden="true">…</svg>
        <div data-scope="prompt" data-part="entry">
          <input data-scope="prompt" data-part="value" type="password" name="password" aria-label="Password" />
        </div>
        <button data-scope="button" data-part="container" data-variant="secondary" data-size="sm" data-held="prompt.action" type="submit">…</button>
      </div>
      <!-- a Notice when the last try failed -->
      <p data-scope="sign-in-prompt" data-part="hint">…</p>
    </form>
  </main>
  <footer data-scope="footer" data-part="container" data-look="status" data-held="sign-in-prompt.foot">…</footer>
</div>
```

## Change

Every CSS file here, `examples/components.html` and `DESIGN_SYSTEM_VERSION` are generated. Change SELF, then write them again:

```sh
pnpm install        # once: the Fontsource packages the font files come from
pnpm generate       # node tools/generate.mjs --write
pnpm fonts          # node tools/fonts.mjs, when a family or weight is added
pnpm check          # lists every file that differs from what the generator writes now
pnpm test           # the generator's tests
pnpm test:browser   # components.css against SELF's resolver, and the bundle against self-web.css, in Chromium (pnpm exec playwright install chromium once)
pnpm build          # node tools/build.mjs: dist/self-web.min.css and dist/fonts/, from the committed files
```

SELF's check, `node systems/self/tools/check.mjs` from the repository's root, runs the same comparison with no install, and fails while a file here is stale or a font file is missing. SELF's `tools/release.mjs` writes this package's version and its generated files with every release.

The font files are copied from Fontsource, each family with its license beside it in `fonts/`: the SIL Open Font License 1.1 for IBM Plex and Lilex. The wordmark needs none: its letters are outlines in `wordmark.js`.

## Next

- Behavior with native HTML first (`dialog`, `popover`, checkboxes, radios), and [Zag](https://zagjs.com)'s vanilla adapter for tabs, combobox, menu and slider, with layers placed by CSS anchor positioning.
- A Stylelint configuration for app CSS that allows only SELF's tokens for color, type and space.
