# Brand assets

The wordmark's rules are in [STYLES.md](../STYLES.md) ("Identity"). These are notes on the assets.

- **[wordmark.json](wordmark.json)** holds the shapes the wordmark is composed from: each letter and digit, the pairs that sit closer (`kerning`), the drawn `://` (`scheme`), the underscore (`caret`), and the moon of the icon and the pebble under it (`icon`). Its unit is a hundredth of the type size, with y down from the baseline.
- **[tool-icons.json](tool-icons.json)** holds the icons of the tools the Tool icon's examples show: the pebble (`ground`) and the drawing on it (`figure`), copied from the repository's [brand/icons/](../../../brand/icons).
- **[hazylua-logo.svg](hazylua-logo.svg)** is `hazylua://` on its own, on a transparent background. It uses the tokens when inlined, and otherwise the light or dark values by the system's preference.
- **[hazylua-icon.svg](hazylua-icon.svg)** is the icon: a moon drawn in one line by hand on an uneven pebble, white on black in light mode and black on white in dark, by the system's preference. hazylua uses it, and so does a tool with no icon of its own. The projects' own icons are in the repository's [brand/](../../../brand).

[tools/wordmark.mjs](../tools/wordmark.mjs) writes both SVG files with `--write`, and the check fails when they are out of date.

## Composing an address

An address is `hazylua://` or `://`, then a name in lowercase letters, digits and single hyphens. Shapes are placed from left to right, starting at x = 0:

1. With `hazylua`: `hazy` as the part `hazy`, then `lua` as the part `lua`, then `scheme.before`.
2. The shapes in `scheme.shapes`, each as the part of its name, all at the same x, then `scheme.advance`.
3. The name, split at its hyphens. Each word but the last is the part `name-start`, followed by `word-gap`; the last word is the part `name-end`.
4. `caret.before`, then the caret's shape as the part `caret`, then `caret.advance`.

A letter moves x on by its `advance`, plus the `kerning` of the pair it makes with the next letter of the same word. `hazy` and `lua` count as two words. The image is as wide as the last x, and `box` gives its top and height: a height of 100 is the type size, and tails reach below it, so the image does not clip.

Every contour starts with an absolute `M` and goes on in relative commands, so moving a shape changes only the `M`.

SELF Web does this in [wordmark.js](../impl/html-css-js/wordmark.js).

## Letters

The outlines are copied from [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk) at weight 500, under the SIL Open Font License 1.1 in [LICENSE](LICENSE). To write them again, install `fontkit` and the package and version `source` names in a folder, then run `node systems/self/tools/wordmark.mjs <that folder>`.
