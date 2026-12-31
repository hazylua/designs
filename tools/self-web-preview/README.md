# SELF Web preview

A static site that shows what the SELF Web package (`@hazylua/self-web`, in [systems/self/impl/html-css-js/](../../systems/self/impl/html-css-js)) gives a page, drawn with nothing but that package. Published at [hazylua.dev/designs/tools/self-web-preview/](https://hazylua.dev/designs/tools/self-web-preview/).

```sh
node tools/self-web-preview/build.mjs [folder]   # default: tools/self-web-preview/dist/
```

Serve the folder with any static server and open `index.html`. Plain Node 20 or later, no dependencies.

## Pages

| Page | Shows |
|---|---|
| Overview | How to link the package, its files, its cascade layers, the theme, mode and density scopes |
| Tokens | Every token in `tokens.css` with its value, a column per mode or density where it changes, and color swatches drawn by the package in each mode |
| Palettes | Every theme in both modes: each color role with the palette and tone it takes. The Palette picker at its top draws every page in the theme chosen |
| Type | The font families with the faces `fonts.css` serves, and each type step with its size, line height and tracking |
| Space and layout | The space scale, the layout classes at work, and every class in `utilities.css` |
| Components | Every component by name in a list per group, then a page for each: its examples, each value of each axis, each state, its anatomy and its markup. A frame part (topbar, sidebar, footer) is drawn in a window with the content around it, and an example with a `window` width in a frame of that width |
| Patterns | Every pattern with parts, grouped as frames, compositions and behaviors, each on a page like a component's: its examples, drawn in a window, its anatomy and its markup |
| Icons | Every glyph in the icon catalog |

## How it is built

Every page is written from SELF's definition and SELF Web's own tooling: the component markup comes from `markup.mjs`, the examples, axis values and states from the same list the component page in SELF Web uses (`gallery.mjs`), and the token values from the same reading of the resolver that writes `tokens.css` (`generate.mjs`). A release changes the site with no change here.

The site carries its own copy of the current release, `self-web/self-web.min.css` `themes.min.css` and its fonts, built by SELF Web's `tools/build.mjs`, which stops when a generated file is older than the definition. So the site works from any folder and on any static host.

Everything on the site is a SELF component in SELF Web's markup, laid out with SELF Web's utility classes: the frame follows SELF's workbench-frame pattern (a sidebar with the wordmark and version chip at its head, the views and the component list as nav items, and the mode and density controls and the status at its foot; no top bar and no footer), sections are panels, figures are stats, values are tables and description lists, samples sit in work grids, and the mode and density controls are segmented controls. `site.css` only places the frame and draws the samples (swatches, tone tiles, the space bars), with SELF's tokens. It touches a component in one place, explained where it does: a panel title that is an `h2`. The components index is a plain list of names per group; the demos are on each component's page. `site.js` makes those controls, the Preview card and the choice of theme work and keeps the choice for the next page.

## Gaps it shows in SELF Web

- **The site's own frame is not a drawn pattern.** SELF Web draws patterns with parts since 29.1.0, but the site's frame is written in `site.css` from the workbench-frame pattern's values, because it holds the site's own pages.
- **`reserve` is not drawn,** so a table's value columns are each as wide as their own text and do not line up; `site.css` gives them one width.
- **Nothing behaves,** so `site.js` moves the chosen option in a segmented control itself.
