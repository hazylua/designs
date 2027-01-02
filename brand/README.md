# hazylua's brand

An archive of the design files that hold the hazylua brand and the icon of every project, with the icons and wordmarks as SVG.

## Where it comes from

The design files are made in Claude Design. They are private, so the links open only for their owner.

| Design file | Copied here | Version | Date |
|---|---|---|---|
| [Brand Guidelines](https://claude.ai/artifact/1EFSTK8a78wAXNE1gM4JDy) | [design-files/guidelines/](design-files/guidelines) | `1798905341-d012` | 2027-01-02 |
| [Brand Iconography](https://claude.ai/artifact/4w2Wz7wPCPxMgogjZmj77P) | [design-files/iconography/](design-files/iconography) | `1798905324-9dba` | 2027-01-02 |

The design files are where the brand is changed. These are copies of one version, so when a design file changes, copy it again and update the table.

Some values live in SELF, and SELF wins where a copy differs from it: the wordmark's shapes and the moon in [systems/self/brand/](../systems/self/brand), and the colors in [systems/self/palettes.json](../systems/self/palettes.json).

## Project icons

| | Project | Drawing |
|---|---|---|
| <img src="icons/hazylua.svg" width="48" alt=""> | hazylua, and any project with no icon of its own | Moon |
| <img src="icons/rewind.svg" width="48" alt=""> | rewind | Singing mockingbird |
| <img src="icons/lookout.svg" width="48" alt=""> | lookout | Open eye |
| <img src="icons/undertone.svg" width="48" alt=""> | undertone | Low wave |
| <img src="icons/my-history.svg" width="48" alt=""> | my-history | Snail |
| <img src="icons/finances.svg" width="48" alt=""> | finances | Sprout |
| <img src="icons/self.svg" width="48" alt=""> | SELF | Fingerprint in one line |
| <img src="icons/agents.svg" width="48" alt=""> | agents | Robot |
| <img src="icons/userscripts.svg" width="48" alt=""> | userscripts | Monkey |
| <img src="icons/python-scripts.svg" width="48" alt=""> | python-scripts | Snake |
| <img src="icons/poe-tools.svg" width="48" alt=""> | poe-tools | Divine Orb |
| <img src="icons/palette-generator.svg" width="48" alt=""> | palette-generator | Palette |

A project's icon sits on an uneven pebble. SELF's sits on a cut slab, because it's a system the projects are built on.

[tools/brand-icons/](../tools/brand-icons) draws the icons above, except the moon, from a small data file. How an icon should look is on the "Drawing an icon" and "Icon backgrounds" boards of the Brand Guidelines.

## What's here

- **[icons/](icons)** holds the chosen icons above. Each is white on black in light mode and the reverse in dark. `moon-black.svg`, `moon-white.svg` and `moon-square.svg` are the moon in one fixed version, for places that don't follow the mode.
- **[icons/saved/](icons/saved)** holds every icon kept for later, named by project and drawing. The five full mockingbirds are the `rewind-little-mockingbird-*.svg` files. lookout's easter eggs are `lookout-cat.svg` and `lookout-peeking.svg`.
- **[wordmarks/](wordmarks)** holds each wordmark for light and dark backgrounds. The letters are outlines of Familjen Grotesk, under [its own license](../systems/self/brand/LICENSE).
- **[design-files/](design-files)** holds the boards of both design files. Open a `.dc.html` file in a browser to see it. `canvas.json` says where each board sits and what it's called. The only change from the originals is that images point to the SVG files here.
