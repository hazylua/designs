# Changelog

The design system follows [semantic versioning](https://semver.org). The current version is in [VERSION](VERSION), repeated in [tokens.json](tokens.json). Every released version is a git tag (`v12.0.1`); 9.0.0 to 11.0.0 were released in the design-system artifact only and have no tag, and their text is in 12.0.0.

- **MAJOR**: something an app must change to keep working or looking right (a rename, a removed token, component or theme, a changed value such as a radius, a rule that now forbids what an app did).
- **MINOR**: something new that changes nothing existing (a component, a token, an option, a rule that only adds).
- **PATCH**: a fix or a documentation change that needs nothing from apps.

How an app uses this file: it records the version it follows in a `DESIGN_SYSTEM_VERSION` file at its root ([AGENTS.md](../../AGENTS.md), "Versioning"). To update, read every entry **newer than that version**, apply each item under **Breaking** (each one says what to do), take what you want from **Added**, then write the new version into the file. `node systems/self/tools/check.mjs <app-folder>` prints exactly those entries.

Entry format: `## [x.y.z] - date`, then optional `### Breaking` (each item ends with "Do: …"), `### Added`, `### Changed`, `### Removed`.

## [45.2.0] - 2027-01-02

The index page's lines drawn cleanly: whole hatching, the sidebar's line behind its marks, and crossings no darker than the lines.

### Added

- **Nav item, `clearing`:** an optional part behind the node at the current place, which hides the sidebar's line inside the open square or ring. In SELF Web, put it before `node`.

### Changed

- **Hatch:** its tile is a whole number of pixels, so the lines meet from one tile to the next. In SELF Web they broke into short steps, in Firefox most of all.
- **Sidebar, `look: index`:** `lines` and `faint` come before `places`, so the drawing lies behind the marks. An app that has the index sidebar moves the two elements.
- **Island, Island group and Index frame:** every ruled line is one opaque color. The lines were see-through, and added up where one crossed another or the hatching.
- **Island, `corner`:** it is open, and the ground's hatching runs on through it. It had a hatch of its own, which didn't meet the ground's. The title's box and every Island group now have the sheet's color, and a group fills what is left of a taller row.

## [45.1.0] - 2027-01-02

A light and dark switch you pull: a beaded chain that hangs from the top of the page.

### Added

- **Pull chain:** the switch, with four ends (`insulator`, `bell`, `tassel`, `ball`) and two lengths. It is pulled straight down and springs back up with a slight sway, and its end swings by itself.
- **Motion, Pull**, and in component files `hang` and `pull`: how a hanging part springs back, sways or fans out, and where a state holds it.
- **`drawings/room.json`:** the chain's beads and its four ends.

## [45.0.0] - 2027-01-02

Two stylings, Room and Desk: subtle lines drawn by hand, and ruled lines that cross. They bring the index page, a drawn edge on every sidebar and a hand-drawn focus box.

### Breaking

- **Room and Desk** are stylings now: how a line is drawn. The two surfaces that had those names are **Glass** and **Sheet**, with the same looks. Do: in your own text and code names, write Glass for the frosted surface and Sheet for the opaque one.
- **Tokens:** `color-room`, `opacity-room` and `size-room-blur` are `color-glass`, `opacity-glass` and `size-glass-blur`, with the same values. Do: rename them where you use them.
- **`surface`:** a region's two values are `sheet` and `glass`, in place of `desk` and `room`. Do: rename them in your screens, and `data-surface="desk"` and `data-surface="room"` in markup.
- **Sidebar:** its edge is drawn by hand with a soft shadow beside it, and a hand-drawn divider lies under its head, in place of two ruled hairlines. They are three new parts. Do: add `divider` at the end of the sidebar's head, and `shadow` and `edge` at the end of its container (SELF Web's README, "The hand-drawn lines"), and drop any border of your own there.
- **Focus:** the ring is a box drawn by hand in four strokes, one of five taken in turn. It stays ruled on fields, on links in running text and on what scrolls or clips. In SELF Web it is the part's `::before`. Do: move any `::before` of your own off a part of SELF's that takes focus, and check that what holds a focusable part leaves 6px around it or doesn't clip.
- **Rules:** `desk-and-room` is now `sheet-and-glass`. Do: rename it where you apply it.

### Added

- **Index frame**, for a page that lists things and says what each one is: a sidebar with a drawing under its places, and every section on a sheet of its own.
- **Island, Island group and Entry:** a section, its entries grouped by the repository they share, and one thing with its icon, name and sentence.
- **Sidebar, `look: index` and `drawing`:** a line beside the places that turns into one of four drawings: Square corners, Hatched strips, Ruler, Grid of crosses. **Drawing button** goes from one to the next.
- **Nav item, `mark`:** `node` and `dot`, a place marked on the sidebar's line.
- **Link, `lines`:** `one`, a name that stays on one line and takes the drawn box, and `up`, a name on a spine.
- **Tool icon, `ink: plain`:** the icon in black on light and white on dark, where it stands for a project in a list.
- **Tokens:** `color-shadow-edge`, `color-icon-ground`, `color-icon-figure` and `size-lane`.
- **`drawings/room.json`:** every hand-drawn line as an outline, drawn by `tools/room-drawings`.
- **SELF Web, `drawings.css`:** the four sidebar drawings, 180 KB, linked only by a page that shows one.
- **Rule `room-and-desk`**, and in "Data is set as data": a name spelled exactly as its folder or repository is set in the mono.
- **Component files:** `ring-style`, `art` and `art-color`, `turn`, a hatch's `lean`, an inset `outside` its parent, and `span: one`.

### Changed

- **Wordmark:** it shows the focus box. It had only the browser's own outline.
- **SELF Web:** a hatch is a small tile that repeats. Firefox dropped most of the lines over a large area.

## [44.0.0] - 2027-01-01

A Dialog fits a phone, a Preview card stays on the page, and trying again looks like an action.

### Breaking

- **Source group:** its state takes a Button where it took a Link, because retrying acts and a highlight means going somewhere. Do: replace the Link that retries a source with a Button, `variant: link`, `size: sm`.

### Added

- **Notice, `act`:** a small link-variant Button in place of the Link, for what fixes the problem from where the reader is, such as trying again.
- **Preview card, `edge` and `side`:** the card lies along the link's end near the page's edge, and over the link where there is no room under it. The implementation chooses them when it opens the card.
- **Component files:** `side: block-start` for an anchored part, and `grow` for a held component.

### Changed

- **Dialog:** in a window under 512 the actions share the foot's width. One that doesn't fit takes a row of its own, as wide as the foot, where before it was left alone at the end.
- **Dialog:** a title or a detail that wraps has its type step's line height. The lines were set solid.

## [43.0.0] - 2026-12-30

Links are highlighted instead of underlined, and a link can show a card of what is on the other side.

### Breaking

- **Link:** a thin line in the wall's hue under the words with a pale strip standing on it, in place of the underline. The strip rises to cover the words when pointed at. The link runs in the line of text around it and breaks across lines as the text does, where before it was one block. Its keyboard ring is square. Do: drop your own underline, hover and focus styles on links, and check each link that sits in a row or a grid of your own, since it no longer makes a box unless its place does.
- **Links:** the Link and the link-variant button no longer look alike. A Link goes somewhere and is highlighted; the button acts and keeps its plain underline. Do: use a Link for whatever changes the page or its address.

### Added

- **Preview card:** what is on the other side of a Link, in a card under it: a name and two to four facts. It opens for a resting pointer or the keyboard, and never on a touch screen.
- **Token** `color-link-line`: the line under a Link, in each theme's own wall hue.
- **Component files:** `direction: inline` for a box that runs in the text around it; `decoration: highlight` with `highlight-color`, `highlight-share` and `transition` for text; `point`, `focus` and `leave` for what sets off a relation.

## [42.0.0] - 2026-12-29

A Dialog says what it is about in its head, splits its parts by function, and keeps its actions at the foot.

### Breaking

- **Dialog:** the head has a glyph in a square of the dialog's tone, and an optional line under the title; `content` holds Dialog sections, not text or fields; the frame has no padding or gap of its own, and its shadow is `shadow-modal`. Do: give every Dialog a glyph and a tone, put what it holds in one Dialog section per function, and drop your own padding around the head, the body and the actions.
- **Dialog, `primary`:** is optional, for a dialog that only offers a way out, such as one at work. Do: in an interface file, list `primary` under `show` where the dialog has one.
- **Progress of a job** is the new Progress, not a Meter. Do: replace a Meter that shows an upload, a download or an export in a place of its own with Progress, at the full width of that place. In a line of text, such as a sidebar's status, the Meter for a table cell stays.

### Added

- **Dialog section:** one function of a Dialog, under a hairline.
- **Progress:** the percentage, an optional amount and a bar 16 high as wide as its place.
- **Dialog, `tone`:** neutral, success, warning or danger, on the glyph's square. `tertiary` is a second decision between the way out and the primary.
- **Field, `label: beside`:** the label at the start of the control's line, 96 wide, and back over it in a window under 512. **`holds: choice`:** a Segmented in place of the Text control.
- **Text control and Segmented, `width: share`:** the width a line leaves over, beside a label.
- **Output, `frame: bare`:** no dotted box.
- **Tokens** `shadow-modal` and `color-shadow-modal`: 6 down, dark enough to be seen on the scrim, and never in the accent.

### Changed

- **Dialog:** the primary button is drawn as one. It looked like the secondary before, unless a dialog picked another look.

## [41.1.0] - 2026-12-29

The search stays inside the sidebar, and the examples show the right tool.

### Added

- **Tool icon, input `tool`:** names whose icon an example shows, so finances has its sprout in the Workbench frame. An app still draws the paths of its own icon file.

### Changed

- **Text control, kind `search`:** 240 wide, or as wide as its place where that is narrower. It stuck out of a Sidebar by 5, and out of an App rail's tree by 8.
- **Reading frame:** its example names its tool, `://chat`. It showed only `://`.
- **Check `components.examples`:** also fails when an example's wordmark has no name.
- **SELF Web preview:** an example drawn at a window's width no longer keeps a tall empty space under it on some page loads.

## [41.0.0] - 2026-12-29

The Sign in screen is one sheet in two halves, with the tool's name large on a hatched one.

### Breaking

- **Sign in:** the wordmark moves into the sheet at the display size and is the screen's title, the sheet is 760 wide at most, and the pattern holds the form itself instead of a Panel. Its parts are now `sides`, `identity`, `ask`, `fields`, `failure` and `action` inside `card`; `content` is gone. Do: rebuild the screen from the new parts, drop the Panel and its "Sign in" title, and put the fields in `fields`. In SELF Web the markup is in its README, "Sign in". Sign in prompt is unchanged.

### Added

- **Sign in:** a failed try has a place of its own over the button, and the button doesn't move when it shows. In a narrow window the hatched half is a band over the form.
- **Examples** of Sign in after a wrong password and on a phone.

### Changed

- **Sign in's example** gives the wordmark a name. It drew the slashes alone.

## [40.0.0] - 2026-12-29

The wordmark is bigger, most of all in a sidebar, where the tool's icon now stands across from it.

### Breaking

- **Wordmark:** it's a tenth bigger: 22 high in a top bar, 44 as the whole title of a screen, and 13 above a centered title. Do: nothing where SELF Web draws it. A tool that draws its own wordmark takes the new sizes.
- **Sidebar:** 240 wide with its hairline, from 249. Do: delete an override of `--sidebar-panel-inline-size` that set 239.

### Added

- **Wordmark, size `sidebar`:** 30 high, for the head of a sidebar. Do: set it on the sidebar's wordmark. Keep `title` where the head also holds a version, a search or a switcher.
- **Tool icon:** the tool's icon in the brand color, at the end of a sidebar's head. Do: put it after the wordmark, with the two paths of your own icon file.
- **`size-wordmark-meta`, `size-wordmark-title`, `size-wordmark-sidebar`, `size-wordmark-display`, `size-wordmark-icon`:** the brand's sizes, apart from the text's.

## [38.1.0] - 2026-12-28

Every example is drawn whole, and the two sites draw it the same way.

### Added

- **Check `components.examples`:** fails when an example, or a choice or state shown on one, leaves out a word, a glyph or a value its drawing needs, or gives one it doesn't show.
- **Closing marks, Hidden parts, Rows that run out of room** (STYLES, Space and shape): a close button sits on the center of its first line, a part that can't appear gives its place up, and a row wraps before its controls touch.
- **`collapse`** on a box or an icon: with `visible` false, it takes no room.
- **Chart:** each line names the input that holds its values, so two series are two lines and not one line drawn twice.
- **Menu:** the path of a drill-in menu has a row of its own, `trail`, on the same inset as the way back. Do: put `path` inside `trail`.
- **Reading frame:** `column` holds the conversation and the composer, one above the other. Do: put both inside it.
- **Examples** for the choices and states that had none, in Button, Switch, Text control, Upload, Panel, Form, Inner navigation, Live data, Polled data, Preferences, Ranges and filters and Verdict table.

### Changed

- **Text control:** one that holds several lines grows with its text on a phone. It stayed one line tall there, and the text ran out of its box.
- **Sidebar:** on a window under 1024 it takes no room. It was invisible and still pushed the content aside. In the App rail look, the search sits 8 from the panel's edges.
- **Description list:** values start on one edge under a label of any length.
- **StatusArea, Dialog, Panel:** the close button and the actions sit on the center of the first line.
- **Date range:** the From and To fields are as wide as their column.
- **Breadcrumbs, Source status, Table:** no gap where a mark is hidden for good, and no sliver of an arrow beside a sorted column.
- **Topbar:** what ends a Command bar sits at its edge on a wide window.
- **Footer, Table footer:** what doesn't fit wraps, and the rows select is as wide as its number.
- **SELF gallery:** `tools/preview.mjs` draws components with SELF Web's markup and stylesheets, in the system's own fonts. It had a second renderer, which printed "[object Object]" for a part it didn't know.
- **SELF Web preview:** an example for a wide window is drawn at that width on a phone too.

## [38.0.0] - 2026-12-28

Wordmarks leave out `hazylua`.

### Breaking

- **Wordmark:** a tool's address starts at `://`, such as `://finances`. Only hazylua's own site keeps the word before it, as `hazylua://home`, unless a tool's owner asks for it. Do: pass `://` and the tool's name to the wordmark, in place of `hazylua://` and the name. The drawing and its colors don't change.

### Changed

- **Examples:** the wordmark, sidebar, top bar, Sign in prompt and frames show `://` addresses.

## [37.0.0] - 2026-12-28

The icon sits on an uneven pebble, in black and white.

### Breaking

- **Icon:** `brand/hazylua-icon.svg` is a white moon on a black pebble, and the reverse in dark mode, in place of the bare moon in the text color. It takes no color from the theme. Do: replace the icon wherever it is used, and make its other sizes and formats again from the new file. A file that can't follow the mode uses the light one, and one that must be opaque puts it on white.

## [36.1.0] - 2026-12-28

A selector for the palettes, which opens in place.

### Added

- **Palette picker:** a button holding the current theme's colors that grows into the list of every theme. Choosing one applies it at once. SELF Web draws it; an app opens it, moves the choice and sets `data-theme`, as with every component.
- **Palette swatch:** a theme in three thin bars, for the picker and anywhere a theme is named.
- **`color-swatch-ink`, `color-swatch-wall`, `color-swatch-spark`:** each theme's three sample colors, the same in both modes. In `themes.css` they need no `data-mode` beside `data-theme`.
- **Preview:** the Palettes page of the SELF Web preview has the picker at its top, in place of a button per theme.

## [36.0.0] - 2026-12-27

New colors. Plum and sky takes the place of Ember and ink: plum in place of black, a pale blue-gray wall around white sheets, one violet that marks where the reader is, and a near-black dark mode. Seven more themes come with it. The icon is the moon drawn in one line.

### Breaking

- **Colors:** every color has a new value, and the brand is violet instead of orange. Do: look at each screen in both modes. A color of your own that was picked to go with the old cream and orange needs a new pick, and an image that holds the old brand colors needs a new export.
- **`color-bg`** is a wall now, clearly darker than a sheet. Do: use `color-surface-2` for a band inside a sheet, such as a day's row in a list, where it was `color-bg`.
- **Table:** group bands, an open row and the Desk look's row under the pointer are filled with `color-surface-2`, not the ground. Do: nothing.
- **Palette tones:** `color-palette-<palette>-<tone>` is now `color-palette-<role>-<mode>`, in `tokens/themes/`. Do: use the color role instead; nothing outside the token files should name one of these.
- **`color-brand-night` and `color-brand-moon`** are gone, with the icon's tile. Do: use the new `brand/hazylua-icon.svg`.
- **Icon:** `brand/hazylua-icon.svg` is a line drawing of the moon on a transparent background, in the text color. Do: replace the old tile wherever it is used, and use the moon for a tool with no icon of its own.
- **Series:** the charts take the theme's own hues, closer to each other than before, and the first shares the brand's. The check asks for a distance of 9 between neighbors, not 15, no longer compares a series with the brand or the filled action, and asks for 3.5 from the three states, not 10. Do: name every series in a legend or beside its mark.
- **Radio:** it is an upright bar, filled with `color-brand` when chosen, and the whole option fills with `color-surface-2` under the pointer. Its parts are `container`, `bar` and `label`; `ring` and `dot` are gone. Do: draw the `bar` part in their place, and give any radio of your own the same bar and hover.
- **Checkbox:** a chosen one holds a small filled square, the new `square-filled` icon, in place of the check. Do: draw that icon as its `mark`; a mixed one keeps `minus`.
- **`opacity-room`** is 0.95 in light mode, so text on glass keeps its contrast over the darker wall. Do: nothing.

### Added

- **Themes:** Walnut and sky, Moss and lilac, Walnut and charcoal, Walnut and periwinkle, Walnut and denim, Black and sky, and Midnight and mist, beside Plum and sky. The resolver has a `theme` modifier. In SELF Web, link `themes.css` and set `data-theme` on the page's root.
- **Check:** every contrast pair and every component is measured in all eight themes, in both modes.
- **Palette generator:** a palette can state its `hue` and `chroma` in place of a source color, and a `palettes.json` holds several themes.

## [35.0.0] - 2026-12-27

A sheet has margins and one left edge. Its content is a centered column, and the page's title, the hairlines, the section titles and the tables start on one line.

### Breaking

- **Page:** the sheet look has an inset of `size-space-group` at the sides, 24 under the head and the lead, and its content is a centered column at most 1280 wide. Under the window cut the sheet still runs edge to edge. Panels keeps its insets and takes the same widest measure. Do: nothing for most screens; set `width` to `full` where the content uses the whole area, such as a grid of cameras.
- **Section:** on a wide window it has no inline padding, so its content starts on its hairline. Its description sits beside the title, and its head is 60 high at least, with actions or without. Do: give a table in a Section the frame `on-sheet` and the padded body. Keep `in-panel` and the flush body for a table with a lead column, group bands or toned rows. Remove any padding of your own that lined content up with the old inset.
- **Section pair:** a gap of `size-space-group` parts the two, in place of the hairline. Do: nothing.
- **Data bar:** it lies on a `color-surface-2` track. Do: remove a track of your own.

### Added

- **Page:** the axis `width`: `column` (default) or `full`.
- **Table:** the frame `on-sheet`, with no inset at either end and no fill under the pointer.
- **Rule:** One inset, now with a sheet's edge in it.

## [34.0.1] - 2026-12-24

### Changed

- **Page:** the heading keeps at least 200 of width, so on a phone the actions wrap under the title. They squeezed it, and could cover its end.

## [34.0.0] - 2026-12-24

A screen of the Workbench frame is one sheet: the title and the content lie on a single `color-surface` area from the sidebar to the window's edge, parted by hairlines. The title on the ground over framed panels stays as the other look of the same component.

### Breaking

- **Workbench frame:** its content is a Page, the frame's part `page`. The parts `page-head`, `heading`, `title`, `description`, `page-actions`, `actions`, `tabs` and `content` are gone, and `main` has no padding or gap. Do: put a Page in `main`, with the same title, line and actions in its parts of the same names (`page-head` is `head`, `page-actions` is `actions`). Then either turn each Panel into a Section and put them in the Page's `sheet`, or set the Page's look to `panels` and put the Panels in its `stack` to keep the old look.
- **Workbench frame:** the phone's bar lies on `color-bg`, so it is told apart from the sheet under it. Do: nothing on SELF Web; any other app takes the new fill.

### Added

- **Page:** the content area of a frame: the title, an optional line under it, the actions, a lead for a notice, the filters or the views, and the content. Look `sheet` (default) is one `color-surface` sheet; look `panels` is the title on the ground over Panels.
- **Section:** a titled region of a sheet, parted from the one before by a hairline, with no frame. It lies only on `color-surface`, as a Panel lies only on `color-bg`, so the check catches either one in the wrong look.
- **Section pair:** two Sections side by side with a hairline between them, equal or two to one.

### Changed

- **Check:** a framed control in a container's body no longer counts as touching the container's top edge when the head lies between them, so an example can put a button in a Panel. A slot that a chosen look requires no longer has to be listed under `show`.

## [33.0.0] - 2026-12-24

The wordmark is redrawn as an image. Low slashes in the brand color take the place of the typed `://`, `hazy` is gray and `lua` dark, and a hyphenated name shows its words by color, without the hyphen. The moon on a night-blue tile is hazylua's app icon.

### Breaking

- **Wordmark:** it is one SVG, composed from the shapes in `brand/wordmark.json`, and no longer text in a font. Its parts are `mark`, the image; the shapes `hazy`, `lua`, `scheme`, `scheme-end`, `name-start`, `name-end` and `caret` in it; and `name`, the address in words, hidden from sight and read by assistive technology. The part `caret-mark` is gone. Do: replace what is inside the wordmark's container. An app on SELF Web takes it from `wordmarkMarkup("hazylua://my-tool")` in the new `wordmark.js`; any other composes it from `brand/wordmark.json` as `brand/README.md` says.
- **Wordmark:** its `name` is the whole address, `hazylua://my-tool`, and no longer `my-tool`. Do: pass the address. A tool that stands apart from hazylua passes `://my-tool`.
- **Removed `font-brand`** and the Ubuntu files in SELF Web, which only the wordmark used. Do: remove the font, its preload and any use of the token.
- **Removed `color-brand-name`.** Do: use `color-text` for the tool's name.
- **Removed `color-brand-lua-fallback`,** the purple `lua` took outside an app; it takes `color-text` there too. Do: use the new `brand/hazylua-logo.svg`.
- **`color-brand-haze`** is lighter in light mode, `#6a655a`. It no longer has to stand 10 apart from the status colors, because it is a gray like `color-text-muted`, which never had to. Do: nothing on SELF Web; any other app takes the new value.

### Added

- **`color-brand-scheme-end`,** the wordmark's second slash, a paler echo of the first, which is in `color-brand`. It has no contrast minimum.
- **App icon:** `brand/hazylua-icon.svg`, a crescent moon in the new `color-brand-moon` on a tile of `color-brand-night`.
- **`drawing` and `shape`,** two types of component part: one vector image, and one color of it. A shape marked `echo` repeats another, so no contrast minimum holds it.
- **SELF Web:** `wordmark.js`, which draws the wordmark for any address, also at `wordmark.js` beside `self-web.min.css` on hazylua.dev, and `wordmark.d.ts`, its types.
- **Check `components.wordmark`:** every letter and digit is drawn, every address given to a wordmark can be drawn, and the two SVG files are current.

### Changed

- **Brand:** the wordmark's slashes join the places that take `color-brand`.

## [32.0.0] - 2026-12-24

The wordmark comes closer to hazylua.dev's own and stays quiet: the tool's name steps back, and an underscore blinks after it only under the pointer or focus.

### Breaking

- **Wordmark:** the tool's name is in the new `color-brand-name`, a step quieter than `color-text`. Do: draw the name in `color-brand-name`; an app on SELF Web gets it from the new `components.css`.
- **Wordmark:** two new parts after the name, `caret` and in it `caret-mark`, an underscore in `color-brand`. It keeps its place at rest, shows and blinks under the pointer or focus, stays on without blinking under reduced motion, and is not read out. Do: add `<span data-scope="wordmark" data-part="caret" aria-hidden="true"><span data-scope="wordmark" data-part="caret-mark" dir="ltr">_</span></span>` after the name in every wordmark, or draw the same by hand.

### Added

- **`color-brand-name`,** the tool's name in the wordmark, held to 4.5:1 on `color-bg` and `color-surface`.
- **Blink,** a motion: on and off in equal halves of 1.1s. A component's box names it as `effect: "blink"`.
- **`silent`,** on a component's part: a flourish assistive technology skips, held to a mark's 3:1. SELF Web's markup writes it as `aria-hidden`.

### Changed

- **Brand:** the wordmark's underscore joins the places that take `color-brand`, because it marks where a terminal waits for input. The check allows it.

## [31.0.0] - 2026-12-20

The line under a table's header is the hairline between its rows in every look, and a check keeps every head that way.

### Breaking

- **Table:** the line under the header (`head`) is `color-border`, the rows' hairline, in every look. Ledger and Grid drew it in `color-border-strong`. Do: draw the header's bottom edge in `color-border`; an app on SELF Web gets it from the new `components.css`.
- **Rule (Space says what belongs together):** the line that parts the first item from a frame's head is the same hairline that parts its items, never heavier or darker; a stronger line marks only an end, such as a total row. The check `components.head-line` fails when a part named `head`, `header` or `…-head` draws a line under it wider than 1 or in a color other than `color-border`, in any look, state, ground or condition. Do: give any head you draw by hand the items' hairline.

## [30.1.0] - 2026-12-20

A second Sign in frame for a tool that asks only a password: a command line instead of a card, with a new Prompt component that SELF Web draws.

### Added

- **Prompt** (`components/prompt.json`), a command line that asks for one value and takes it on Enter: a chevron in `color-brand`, the value in the mono, a reveal button when the value is secret (`sensitive`, yes by default) and a small secondary button that submits, after the Enter key's glyph. 40 high, with the Text control's outline, hover, focus, invalid and disabled states.
- **Sign in prompt** (`patterns/sign-in-prompt.json`), a frame: the wordmark at the display step as the screen's title, the command it waits on in the mono after a dollar sign in `color-brand`, one Prompt, a Notice when the last try failed and a line on what happens next, in a column 440 wide at most, over a status line (Footer, look status) at the window's foot. SELF Web gives the screen the window's height and keeps it clear of a phone's notch and home indicator. The README shows the markup.
- **Wordmark** `size` display, at `size-type-display`, for the Sign in prompt's title.
- **Brand:** a Prompt's mark, and the dollar sign before a Sign in prompt's command, mark where the reader types, so they may take `color-brand`. The check allows those two places and no others.
- **Icons:** `corner-down-left`, `dollar-sign`.

## [30.0.0] - 2026-12-20

The workbench frame is drawn whole by SELF Web, as finances draws it, so any app gets the same frame from the same markup. It holds the Sidebar component instead of parts of its own, gains the phone's bar and the Tab bar beside the content, and a new frame, Sign in, centers the wordmark over one panel.

### Breaking

- **The workbench frame holds a Sidebar** (look list) as its `sidebar` part, in place of its own `side-top`, `side-head`, `wordmark`, `version`, `navigation` and `status` parts. Do: draw the sidebar as a Sidebar held with `data-held="workbench-frame.sidebar"`: the wordmark in its `head-content`, the places and group names in `places`, the status and the last places in `foot-content`; an interface's `status` goes to the page's `actions` or the Sidebar.
- **`actions` sits in a new `page-actions` box,** 8 apart, and `tab-bar` is held by `frame`, not `main`. Do: wrap the page's actions in `page-actions` and place the Tab bar after `main`.
- **The workbench frame's measures changed** to the ones finances is drawn with: the page's head is 80 high at least with 24 above the title (was 48, with the main's 24 above it), 16 under the window cut; the main has no padding above it; the title wraps instead of being cut. Do: nothing for an app that draws the frame with SELF Web; an app drawing it by hand takes the new measures.

### Added

- **Workbench frame parts:** `phone-bar`, the bar under the window cut with `phone-wordmark` and a `phone-end` box holding `phone-status` (the source's Dot and Sync now).
- **SELF Web draws what a frame's looks cannot say yet** (`tools/frames.mjs`, after every component in `components.css`): the window's height, a phone's safe areas, a stable scrollbar gutter, parts shown on one side of the window cut only, the Sidebar as a Drawer (a native popover, opened by the Tab bar's More with no script, with the close button in its head), the Tab bar fixed to the bottom edge. The README shows the markup.
- **Sign in** (`patterns/sign-in.json`), a frame: the wordmark over one Panel 360 wide at most, centered in the window, the panel roomier, its title at the title step and its submit button the panel's width at 40 high.
- **Icons:** `key-round`.

## [29.1.0] - 2026-12-19

The frame of a tool gets its other bands: a Topbar, a Sidebar and a Footer, each in three looks, and a Topbar frame that holds them, for a site or a tool whose places fit in a bar. Three layouts for the content, a Menu that pages long levels and can rise as a sheet, and an Autocomplete that asks several sources at once and says where each stands.

### Added

- **Topbar,** the band across the top of a tool, in the Room: `look` crumbs (a Breadcrumb bar, 48 high), command (a 40 high Command bar with a command search in the middle and a row of open views under it) or tiers (the product's sections on top and the page's own tier, its title, views and actions, under them). Under the window cut the middle goes.
- **Sidebar,** the Room at a tool's inline-start: `look` list (Nav items under group names), tree (an app rail of areas beside a tree of the area's places) or workspace (a Workspace switcher at its head and larger rows), and `width` open or rail (56 wide, icons only).
- **Footer,** the band at the foot: `look` status (a 28 high status line of Status items, pinned to the window), columns (a site's columns of links, the wordmark and a bar with the license and version) or line (one line under the content).
- **Components for them:** Breadcrumbs, View tab (an open view, with a dot for unsaved work and a close button; the current one carries `color-brand` along its top edge), Status item, Tree item (a section that folds or a place, inset by depth, with a figure at the end) and Workspace switcher.
- **Autocomplete,** a field that asks several sources at once: `look` grouped (one Source group per source), tabs (Source tabs over one ranked list, with a progress line under the field) or inline (the sources' state in the field, the last answer stale until the next lands). With **Option**, **Source status** (waiting, searching, slow, answered, empty, failed, cached, offline), **Source tab** and **Source group**.
- **Menu** pages a long level: a `filter` above the items and a `pager` below them ("1–8 of 23", previous and next). Its new `present` axis rises it as a `sheet` from the window's foot on touch, with a handle and a dot for each level drilled through (`steps`).
- **Nav item** gains `size` lg (36 high, a card's rounding, for a workspace sidebar) and `word` hidden (the icon only, for a rail).
- **Patterns:** Topbar frame (a Topbar, an optional Sidebar, the content and a Footer), and three compositions for the content: Reading column (600 wide, breaking out to 880), List and detail (the detail covers the list under its container cut) and Panel grid (Stats, a wide band, then panels as many columns as fit).
- **Brand** marks one more place: the current View tab, along its top edge.
- **Avatar,** a person as their initial on a round tile in the brand's tint, `size` sm, md or lg, for the account in a Topbar or at a Sidebar's foot.
- **Sidebar** holds the account at its foot (`account`: an Avatar, a name and a button) and gains `width` closed (the panel takes no room).
- **Menu** gets a header that names the level (`title`), the path from the third level (`path`) and a close button for a sheet (`close`); Back is optional. **Menu item** can carry a Category's mark (`mark`) and a check for the value already chosen (`chosen` yes). A submenu `beside` its item now opens at its inline-end, level with it: anchored layers take `side` inline-end.
- **Breadcrumbs** separate places with a slash in a strong edge and can open the current page's siblings (`siblings`, a chevron).
- **Category** gains `word` hidden, the mark alone; **Source status** gains `word` hidden, for a Source tab or the field's end, and says when a waiting source will ask (`delay`). **Source group** has a `note` under its options. **Table** gains `head` hidden, for a short list in a panel. **Text control** gains `width` wide (360). **Notice** gains `frame` flush (square, for a band across the edge of a layer). **Work grid** gains `frame` in-panel (no border or rounding of its own, one line along its top under the panel's head), for a Panel's flush body.
- **Patterns** have more of the screen: Panel grid a page head (title, range, main action) and a `pair` of a wide panel beside a narrow one, two columns to one; Reading column an eyebrow, a heading and the column again under the breakout (`after`); List and detail a filter over the list (`list-head`), the detail's top line (`bar`: Back, the id, its actions) and its head (name and figure). The list is 340 wide.
- **SELF Web draws patterns with parts** into `components.css`, the same way it draws components, and the preview site has a Patterns page for each.
- **Examples follow the design document they came from.** Every new component's and pattern's examples are the layout-and-navigation canvas's own: the same looks, states, widths and content. An example can give a `window` width, drawn in a window that wide; a pattern's example can hold its components' uses (`holds`) and give words (`text`).
- **Icons:** `bell`, `coffee`, `cloud-off`, `credit-card`, `file-text`, `history`, `keyboard`, `mail`, `message-square`, `palette`, `panel-left`, `piggy-bank`, `receipt`, `slash`, `store`, `target` and `wifi-off`.

### Changed

- **The palette is Ember and ink** (Yago's pick from six whole palettes). The ground is warm stone, like paper (`color-bg` #f5f0e9, was the blue-gray #f0f4f8), and the neutrals follow it. Actions are ink, near-black in light mode and near-white in dark, in place of indigo. The brand is ember (#d35911 light). Success, warning and danger move to a forest green, an ochre and a crimson, and the series to teal, ochre, violet, olive, rose and slate blue. Token names are unchanged; only values move. The wordmark's haze is a warm gray.

- **SELF Web starts every component in its own case.** A component placed in a slot set in capitals, such as a Tree item among a Sidebar's group names, took the capitals; a button escaped them only by the platform's default. Each component's outermost part now sets `text-transform: none` unless it sets capitals itself.
- **Rounded frames never nest** (STYLES, Radius, and principle 12): a frame that fills a rounded frame or reaches its edge is square, and drops its border where it fills its parent. A new check, `components.rounding`, fails any example that places a rounded, framed component against a rounded frame's edge; it found a Bulk bar in a Table's toolbar, which gains `frame` flush. The preview site's work grids in panels take `frame` in-panel, and its drawing windows are square.
- **Two more principles from review** (rules `hairline-under-head` and `every-key-shown`): where hairlines part a frame's items, one also parts the first from the frame's head; and where a surface shows its keys, it shows every key it answers to, paging included.
- **A Menu's layer no longer scrolls;** a long level pages instead, so a submenu beside it is never clipped by its parent.
- **An Option's loading bars lie over its room** instead of in the row, so an answered option's figure sits at the row's end.
- **SELF Web shows an optional box** when a part inside it is given words, as a Segmented option's count is.
- **The gallery draws a band across the window,** a component whose width fills its place and which answers to the window's width (Topbar, Footer), one drawing to a row, and anything else of the frame (Sidebar) in wide cells. The cascade test draws a window condition in a window narrower than its cut. The bundle test reads each element's values against one list of longhands, and has 10 minutes, as the gallery grew.

## [29.0.0] - 2026-12-18

A Table is its own component with three looks on one markup: Ledger for reading, Grid for editing in place, Desk for acting on one row at a time. Its rows, cells and header cells are its own parts in one grid of columns, and what sits around the rows is a set of small components: Table toolbar, Table footer, Table detail, Pagination and Category.

### Breaking

- **Table's anatomy is new.** The header and the rows sit in a new `grid` part, which scrolls sideways. `head-number`, `head-number-text`, `number` and `number-text` are now `head-cell`, `head-text` (in `head-label`), `cell` and a `cell-value` slot that takes words or a component (Amount, Dot, Chip, Category, Delta, Data bar, Meter, Spark, Checkbox, Text control). `head-name-text` sits in `head-name-label`. Each row has a `lead` cell before its name (a Checkbox, a number or a category tile, in a `lead-mark` slot) and an `end` cell after its values (actions, in an `end-mark` slot), in place of `marks` and `mark`. Do: rewrite a table's markup on the reference markup SELF Web's examples show.
- **Groups and the total are rows,** chosen by a per-row `kind` axis (`row`, `group`, `total`, `loading`), not parts of their own: `group`, `group-name`, `group-chips`, `group-count`, `group-rollup`, `total`, `total-name`, `total-number` and their texts are gone. A group is a band 32 high on a fill a step from the rows, its rollups muted at `size-type-meta` in their columns. Do: draw a group as a row with `data-kind="group"` and its rollups as its cells' values; draw the total as a row with `data-kind="total"`.
- **The `spacing` axis is gone;** the new `look` axis (`ledger`, the default, `grid`, `desk`) sets the rows' height and the cells' padding. Do: a tight table takes `look: grid`; any other drops `spacing`.
- **The column count comes from the `columns` list,** and a cell's alignment from its own `align` axis (`start`, `end`); a header cell's from `column-align`. Do: give each number cell `data-align="end"` and its header `data-column-align="end"`.
- **Bulk bar** takes the place of the table's toolbar, in the table's `toolbar` slot, instead of lifting over its foot. Do: place it in the toolbar slot while rows are chosen.
- **Verdict table** puts its verdict in a column of its own instead of the table's marks. Do: move the Dot, Chip and Delta into a cell of a verdict column.

### Added

- **Table's looks:** Ledger (hairline rows 40 high, a 3px `color-accent` rail on a chosen row), Grid (a cell grid 32 high at `size-type-small`, row numbers on `color-surface-2`, the name pinned, a glyph and a menu on each header, a 2px ring on the cell with focus, the cell being edited on the pop shadow) and Desk (rows 56 high, a category tile and two lines of name, actions shown under the pointer or focus, rows that open onto a Table detail).
- **Table's new axes:** `lead` (none, check, number, tile), `end` (none, actions), per row `open`, per cell `content` (text, secondary, technical, figure) and `cell-state` (rest, active, editing, invalid), and per header cell `resizing`; states for a hovered header, a hovered row and a focused row; optional `head-icon`, `head-menu`, `head-name-icon`, `head-name-menu`, `name-detail` and `end-open` (a chevron that turns down on an open Desk row) parts, a `head-resize` handle; `toolbar`, `footer` and `state` slots.
- **Components:** Table toolbar (views or a search, the row count, the table's actions and a line of filters), Table footer (words, figures about the chosen rows and the Pagination; a status bar under a Grid), Table detail (terms over values in equal columns, and the row's actions), Pagination (previous, page numbers with ellipses, next) and Category (a category's series color and name as a dot, a chip, a pill or a tile with its glyph).
- **Text control** gains a `search` kind, with an optional magnifier `icon` and a `shortcut` key at its end, and a `width` axis whose `hug` value fits a short choice. **Checkbox** gains a `word` axis whose `hidden` value reads its label without showing it. **Segmented** gains an optional `option-count` badge per option.
- **A box's `span`** can be `rest`, the columns after the first, so an open row's detail starts under the name.
- **A box's tracks** can be `{ "fill": n }`, n shares of the width left over, and a repeated column can take `"share": true`, as wide as its widest cell and a share of what is left. An item of a list can fill a slot with uses and words and give an icon its glyph; SELF Web's reference markup draws both.
- **Icons:** `arrow-up-down`, `briefcase`, `car`, `circle-dot`, `circle-help`, `columns-3`, `hash`, `music`, `pill`, `rows-3`, `shopping-bag`, `shopping-cart`, `split`, `text`, `tv`, `utensils` and `zap`.
- **Vars may be `transparent`,** for a look that draws no line where another draws one.

### Changed

- **The design-review app is retired:** `tools/design-review/` and its workflow are removed, so the system's questions no longer have an MCP server; `node systems/self/tools/query.mjs` answers them as before. The app's last version is in the repository's history before this release.
- **The check** crosses the other axes of a component with repeated parts with its first root axis only (a table's look), varying one root axis or one part's axes at a time, rather than every axis with every other: the table's axes crossed whole made over a million combinations. Its report keeps a part's choices at rest on the first ground, and resolving a look skips the values that need no substitution, so the whole check runs in about a second and a half.

## [28.1.0] - 2026-12-17

Links get a component of their own, Notices and the current navigation item take the shapes the review canvas drew, and browsers stop adding marks of their own to SELF's components. Firefox painted an autofilled password field yellow; now every browser keeps the field's ground and text color, and the other marks a browser adds on its own are taken off the same way. A box that cuts what overflows it no longer cuts the descenders and accents of a 1em line.

### Added

- **Link**, a component for going somewhere in a few words: `tone` accent (in running text: the accent over a lighter line of it, 75%) or quiet (naming a row, a cell's figure or a place: the text's color over a `color-border-strong` line), an optional `external-link` glyph for a link that leaves the tool. Hover turns it `color-accent-hover` with a 2px line. Text parts take a `decoration-color`, and the check measures an underline in its own color as a line, 3:1 on its ground.
- **Platform marks** (STYLES.md, Shape): a component looks the same in every browser. The autofill tint, number steppers, a search field's clear button, Edge's second password reveal and clear buttons, Firefox's red glow on an invalid field and its dotted inner border on a focused button, the disclosure triangle, and Firefox's faded placeholder are taken off or drawn with SELF's values.
- **SELF Web's base layer does this for every element with a `data-scope`,** and also sets `text-size-adjust: 100%`, keeps `hidden` hiding a component whatever its display, drops the tap highlight, keeps a fieldset inside its column and lets a textarea resize only vertically.
- **Segmented `size` sm,** 24 high with the meta type, for a choice in a panel's head beside small buttons, such as a chart's range (1M, 3M, All).
- **Ink past a line** (STYLES.md, Shape): a line is 1em tall (Axiom 2), so its descenders and accents reach past its box; a box that cuts what overflows it leaves them whole.

### Changed

- **A Notice is drawn as the review canvas drew it:** the tone's icon on its first line, its words beside it, and an optional Link at the inline-end (new `action` part) for the way onward. It has no rail any more, so its corners are all the card's; a title is 500 in the text color. Do: drop a Notice's `edge` and `bar` elements, put its words in the new `body` part, add the `icon`, and move a link out of the message into `action`. `size-rail-edge`, `size-rail-bar` and `size-notice-start` are no longer read by any component.
- **The current Nav item is filled with the new `color-brand-tint`,** a light tint of the brand (the raised surface in dark mode), as the canvas drew it, so the place the reader is in reads at a glance. Brand (STYLES.md) allows the tint there and nowhere else.
- **A secondary Button is filled with `color-surface`,** not `color-surface-2`, as the canvas drew it: white inside its hairline, so on a panel it no longer reads as a grey chip.
- **SELF Web writes an inset ring of no width as no shadow.** Firefox drew specks at the rounded corners of every ghost, secondary and link button, from an inset shadow 0 wide in the text color.
- **A line that scrolls has room for its ink.** A scroller cuts both axes, so the Text control's value, a Notice's detail and Output's text cut the bottoms of g, p and y and the tops of accented capitals in every browser. Each now has 0.25em of padding above and below, taken back by its margin, so it still measures 1em.
- **A native select takes the normal line height.** Firefox cuts a select's text to its line box, so a select as a Text control's value lost its descenders. Chromium and Safari center the text whatever the line height, so nothing changes there.
- **A box that clips writes `overflow: clip`, not `hidden`.** Hidden made a scroll container: focus could scroll what it cut out of place, against Axiom 1. A box without corners (a Panel's body) cuts 0.25em outside its padding, so text at its edge keeps its accents (Chromium and Firefox; Safari has no `overflow-clip-margin` yet and still cuts there).

### Fixed

- **circle-alert, monitor and sheet draw their lines again.** The catalog's reader dropped attributes with digits in their names (x1, y2), so each line came in empty and only the circle or frame was drawn. The check now names an element with no attributes.

## [28.0.0] - 2026-12-17

Every screen gets one lead, and the rest steps back. Indigo becomes the one color of action, the neutrals lean blue instead of lavender, and success, warning and danger each keep a hue of their own. Type gains three weights and two steps, labels move to sentence case in the sans, and money, dates and counts leave mono for the sans with tabular digits. Space between components comes in four distances, controls in two heights, and frames get rounder corners. The brand marks where the reader is. Panels lose their title band, the workbench frame is led by its sidebar, and nine components arrive for tools that filter and sum money: Amount, Data bar, Empty state, Sync status, Filter chip, Filter menu, Date range, Bulk bar and Tab bar.

### Breaking

- **The accent is indigo, from a palette of its own** (`#4259c9` light, `#7f94ff` dark), no longer the ink of the primary. Links, selection, focus and information take it. Do: nothing where a screen uses `color-accent`; check any screen that relied on the accent reading as text, such as an accent-colored title, and set it in `color-text`.
- **New `color-accent-fill` and `color-accent-fill-hover` carry the filled action:** the primary button, a checked Checkbox, Radio and Switch, the Composer's send. They equal the accent in light and are a deeper indigo in dark, where white on the link indigo would not reach 4.5:1. `color-accent-contrast` is white in both modes and is read on the fill, no longer on `color-accent`. Do: draw any filled control of your own on `color-accent-fill`, with `color-accent-fill-hover` under the pointer.
- **Every color changed.** The neutrals' hue moved from lavender toward blue, success, warning and danger are no longer harmonized toward the primary and keep their own hue bands, and the brand is a touch warmer. Do: nothing where a screen uses the tokens; replace any color an app copied by value.
- **The chart series have a new order and new hues:** teal, gold, purple, lime, rose, steel. Indigo left the series so a bar never reads as a button. Money out is `color-series-3` and money in `color-series-1` (Color, Money). Do: check charts that assumed series 1 was blue; map money out and money in to series 3 and 1.
- **Three weights:** 400 to read, 500 to press or scan (buttons, tabs, navigation items, field labels, column heads, chips, figures), 600 for a title at `size-type-title` or under. A state never changes a weight, and the check enforces it. Do: serve IBM Plex Sans 500 and 600 and Lilex 500 (SELF Web's `fonts/` has them), and remove any weight change on selection or hover.
- **Type steps:** `size-type-title` is 20 (from 18); new `size-type-overline` 11, only for wayfinding in capitals, and `size-type-headline` 28, for a page title in `font-display` and a panel's lead figure. Do: check layouts that measured a title at 18; set page titles at `size-type-headline` in `font-display`.
- **Labels are in sentence case in the sans; capitals only for wayfinding** (a navigation group, an eyebrow), in mono at `size-type-overline`. Stat labels and table heads change. The check refuses capitals at any other size. Do: drop `text-transform: uppercase` and letter spacing from labels, and set column heads at `size-type-meta`, 500, muted.
- **Data is set in the sans with tabular digits:** money, quantities, counts, dates and times, in Stat, Table, Delta, Meter, Slider, Timeline, Chart, StatusArea and Upload's size. Mono stays for ids, hashes, paths, codes and text copied from another system. Do: set figures in `font-sans` with `font-variant-numeric: tabular-nums`.
- **Space between components is 8, 16, 24 or 40** (multiples 2, 4, 6 and 10 of `size-space`); 4, 6 and 12 are only for inside a component. New `size-space-group`, 40. SELF Web's spacing classes are now `gap-0`, `gap-2`, `gap-4`, `gap-6` and `gap-10` (and the same for padding); `gap-1`, `gap-3` and `gap-8` are gone. Do: replace `gap-1` and `gap-3` with `gap-2` or `gap-4`, and `gap-8` with `gap-6` or `gap-10`.
- **Controls are 32 high, `size-control-h`, and small ones 24, the new `size-control-h-sm`;** a small Button takes it. Do: check rows and bars that counted on 28.
- **Rounding:** `size-radius-ctl` 4 (from 2), `size-radius-card` 6 compact and 8 roomy (from 2 and 4), `size-radius-bubble` 8 (from 4). Do: nothing where the tokens are used.
- **Panel has no title band.** Its head is on the frame's inset with no fill and no hairline, its title is `size-type-prose` at 600, a new optional `description` part sits under it, and its body is 16 in. The `stripe: brand` value is now `size-rail` wide and marks the screen's lead panel. Do: remove any title-band fill an app drew, and wrap the title in the new `heading` part.
- **Stat is a figure, not a tile:** its label is sentence case at `size-type-small`, its value the sans at 500, with a new `prefix` part for a currency, a `size` axis (md, lg, xl) and a `frame` axis whose `bare` value drops the frame for a strip or a panel. Stats side by side form a strip in a Work grid instead of tiles in a well. Do: replace a well of Stats with a one-row Work grid of bare Stats.
- **Table:** heads in sentence case on no fill, numbers in the sans at `size-type-body`, cells 12 by 12 with the first and last on 16, group names at 600, the total's numbers at 500, and a per-row `selected` axis. Do: nothing where SELF Web draws it; an app drawing its own table takes the new values.
- **Nav item is one line:** an optional icon, the name at 500 and an optional `count`, at the control height. The `meta` line is gone, and the current item's rail and icon take `color-brand`. Do: move a nav item's metadata elsewhere, and wrap icon and name in the new `lead` part.
- **Tab's current underline is `color-brand`,** its label at 500 in every state, 40 high with no inline padding; Tabs sit 24 apart on a hairline. Do: nothing where SELF Web draws them.
- **Workbench frame is led by its sidebar:** the wordmark at the sidebar's head, the navigation (with overline group names) under it, and the status at its foot; the page's head holds the title, its actions and tabs. The header, divider and footer are gone. Do: move the header's wordmark into the sidebar, the title into the page's head and the footer's status into the sidebar's foot.
- **Ranges and filters is a filter bar:** search, a `range` slot (Date range or Segmented), Filter menus, actions, and a row of Filter chips. Do: put the range's Segmented into the `range` slot.
- **Notice:** no hairline unless it is a failure, padding 12 by 16, title at 600. **Field:** label at 500, 8 between its parts. **Description list:** 12 between rows, 24 between label and value, values at `size-type-body`. **Work grid tile:** 16 in. **Wordmark:** `lua` in `color-text`. Do: nothing where SELF Web draws them.
- **Principles:** Composition over decoration is now **One lead, then quiet**, Quiet surfaces is now **Quiet ground, clear signals** (same rule ids), and a new principle, **Space says what belongs together**, sets the proximity rules. Do: give each screen one lead.

### Added

- **Components:** Amount (money in text or a cell, its sign and tone by flow), Data bar (a magnitude in a cell, with the period before as a tick), Empty state, Sync status, Filter chip, Filter menu, Date range, Bulk bar, Tab bar and Tab bar item.
- **Chart kinds and history:** a `kind` axis whose `step` value holds each value until the next, for a balance, through a new `curve` property on lines; and an optional `history` part, a dashed upright line with "History starts", placed by a new `history` input, so a chart never draws before its data begins. New rule `no-invented-history`.
- **Rules and checks:** `weight-by-role`, `labels-sentence-case`, `brand-places`, `proximity` and `fonts-preloaded` (SHOULD), with the checks `components.weights`, `components.case`, `components.brand` and `components.proximity`; a pattern's gap must be one of the four distances. The series must also stay apart from the filled action, the brand and the three states.
- **SELF Web writes `fonts-preload.html`,** a preload link per face, so a cold visit has every face at first paint.
- **Icons:** `layout-dashboard`, `arrow-left-right`, `repeat`, `chart-column`, `sliders-horizontal`, `chevrons-up-down`, `table-2`, `tag`, `sheet`, `wallet`, `landmark`, `list-filter`, `bookmark` and `undo-2` join the catalog, for a money tool's places and actions.

### Changed

- **The type minimum** is 11 for the overline only; every other step stays at 12 or more.
- **STYLES.md, Color** gains Brand and Money rules; Type gives each role its step, face and weight; Space and shape names the four distances and the one-inset rule.

## [27.0.0] - 2026-12-16

A Table's columns line up across its header, rows and total, and its sort arrow sits on the sorted column, pointing the way it runs. A box's columns can be named tracks that rows take from their holder.

### Breaking

- **Table's caption is a padded row** holding a new `caption-text` part, and the table is named from `caption-text`. Do: wrap the caption's words in a `caption-text` element inside the `caption` element.
- **Table's sort arrows are chosen by axes, not shown:** `sort` is no longer optional, and the new `name-sort` axis (none, ascending, descending) shows it on the first column. A number column takes the new `head-sort` arrow, before its words, from its own `column-sort` value, given per column. Unsorted, an arrow is hidden and keeps its place, so nothing moves when the sort changes. Do: replace `show: ["sort"]` with `name-sort`, or `column-sort` on the sorted column, and write a `head-sort` arrow in each number header.
- **Table's group row and total read apart from its rows.** The group row is no longer filled like the header, and its chips sit beside its name; the total's numbers are in the text color under a `color-border-strong` line, its word muted. Do: nothing, unless an app draws the table itself.

### Added

- **A box's columns can be tracks, and a row can take them from its holder:** `columns: { "tracks": [...] }` names each column (`fill`, `hug`, or `{ "repeat": <list input> }` for one per item), `columns: "parent"` makes a box one row of its holder's grid, its cells in the holder's columns, and `span: "all"` makes a part a row across every column. The Table uses them, so a column's header, values and total line up whatever each cell holds; before, each row sized its own cells. SELF Web draws them as a grid with subgrid rows, and its markup writes the list's length as `--<list>-count`. Do: an app writing a Table by hand sets `--columns-count` on its container.
- **An item of a list may give an axis of any part that repeats over that list,** as a Table's columns item gives its header's `column-sort`.

### Changed

- **SELF Web shows a part an axis of what holds it shows.** `inherit` written into a custom property inherits the property, so a part shown by its holder's value (a Table header's arrow) took the hidden value from further out; the property is now left unset, and the part takes its holder's visibility, color or size as `inherit` meant.
- **SELF Web's browser test reads one case at a time,** since the Table's hundred cases outgrew the renderer in one read.

## [26.0.0] - 2026-12-16

SELF Web draws a component's values and an example's own words, control outlines are softer in dark mode, a Delta drops its triangle, and a dotted edge is drawn as round dots. Examples now give real content where they repeated sample words, and several drawing bugs are fixed.

### Breaking

- **Delta has no icon.** The `mark` part and its triangle are gone; direction is carried by the sign and the hidden word, and Flat has no sign. Do: remove the Delta's `mark` element from your markup.
- **`color-border-strong` is softer in dark mode:** neutral-variant tone 43 instead of 51, still 3:1 on `color-bg` and `color-surface`. Light mode is unchanged, already at that floor. Do: nothing, unless a screen used `color-palette-neutral-variant-51`, which is no longer written; use `color-border-strong`.
- **Meter's bar and fill are rounded 4,** not `size-radius-ctl`, and its hatch is a shade closer to its tone (16% toward the surface, from 32%). Do: nothing, unless an app draws the meter itself; then take the new values.
- **Stat's padding is 12 by 16,** from 8 by 12. Do: nothing, unless a layout counted on the tile's old height.

### Added

- **An example can give each item of a list its own words, and a held component its own use.** An item of a list a part repeats over may be an object: for a repeated held component, a use of it (`picks`, `inputs`, `show`, `state`, `text`, `holds`); for a repeated box, its keys are an axis that repeats with the box (that item's value), an input (a list for a part repeating inside it) or a part (its words in this item). The new example key `holds` gives a held component that appears once its own picks, inputs, shown parts, state and words, as a Stat's Delta its change. The check reports a key an item or `holds` gives that the component has no use for.
- **Examples with real content** where they repeated sample words: the Description list, Timeline and Table give each row its own values (the Table two value columns and a total), the Fieldset two different fields, the Segmented control its chosen option, the Field and Fieldset paths in their controls, the Stat its Delta, the Drawer its panel's body, and Chip and Dot examples of their own.
- **SELF Web draws a scrollbar:** every element takes a thin bar in `color-border-strong` mixed halfway into its ground, with no track, the fallback STYLES' Scrollbar rule gives where a platform allows only colors. Before, the browser drew its own, with arrows.

### Changed

- **SELF Web's markup writes every number input as a custom property on the outermost part** (`style="--value: 0.62"`), which `components.css` already read. A Slider drew its thumb at 0 and a Meter an empty track whatever their value. An app writes the same property. Do: nothing, unless an app writes a Slider or a Meter by hand; then set `--value` (and the slider's `--recommended`) on its outermost part.
- **SELF Web's markup draws a list's items** from the objects above, an item's own axis value on its part and on what it holds (a Timeline event's tone colors its marker), and the words a use gives a slot that takes text, such as a Panel's or a Dialog's body.
- **SELF Web draws a chart's line against its axis:** a line is an SVG, so its extents are written even where it is overlaid, and it is scaled to the axis's ticks where they are numbers. It took its square viewBox's ratio and drew past the plot once the plot was wider than tall, and was scaled to its values' own range, not the axis beside it.
- **SELF Web: a part that grows down a column and scrolls there starts from its content's height** (`flex: 1 1 auto`). A Dialog's body, from 0, took no height at all in a dialog as tall as its content.
- **SELF Web draws a dotted border as STYLES' round dots,** 1.5 across and 4 apart, in the border's color, instead of the browser's square dotted border. A look that turns it solid, such as an Upload under the pointer, takes the dots away.
- **SELF Web's hatch lines are anti-aliased:** each line's edge fades over a pixel instead of stepping, so a diagonal no longer looks jagged.

## [25.2.1] - 2026-12-16

SELF Web no longer underlines a component whose outermost part is a link.

### Changed

- **SELF Web's reset sets `text-decoration: none` on every part.** A tab, a nav item, the wordmark and any other component drawn on an `<a>` kept the browser's underline, which no look in SELF asks for. A look that does draw one, such as the button's `link` variant, still sets it on its own part. Do: nothing.

## [25.2.0] - 2026-12-14

SELF Web draws every component: `components.css` is written from the component files, and a page shows each one. SELF Web is also served on hazylua.dev and published as an npm package.

### Added

- **SELF Web's `components.css`:** every component in `components/` and in each extension, drawn from its file. Each part is an element with `data-scope` and `data-part`; axis values are `data-<axis>` on the outermost part; a held component is its own outermost part with `data-held="<holder>.<part>"`. A state is real when its trigger is (`:hover`, `:active`, `:focus-visible`, or the WAI-ARIA state it exposes) or when the element has `data-<state>`. A look on a ground is a container style query on `--self-ground`, which body, each mode scope and each component box whose fill is a ground set. Conditions are media queries, a container query on the component's own width, and `:dir()`. Every rule has no specificity and follows the resolution order, so the later look wins as it does in the resolver; what changes is a custom property declared on the outermost part, so a component inside another of its kind draws from its own values. `tools/markup.mjs` writes the markup for one use.
- **`examples/components.html`,** generated with the stylesheets: every component's examples, each value of each axis and each state, in both modes and densities.
- **`pnpm build` in SELF Web** writes `dist/self-web.min.css`, the five files `self-web.css` imports in one minified file, with its fonts beside it, for a page to link with one request. It builds only from files that match the definition.
- **SELF Web on hazylua.dev:** the site's deploy serves the bundle and its fonts at `/designs/systems/self/impl/html-css-js/self-web.min.css` for the current release and at `…/html-css-js/<version>/self-web.min.css` for each release from this one, built from its tag, with a page listing them and the component page. The fonts may be loaded from any site.
- **SELF Web as an npm package:** each release is published to GitHub's npm registry as `@hazylua/self-web` by the new Publish SELF Web workflow, carrying the stylesheets, the fonts, the bundle and both licenses. It is private like the repository: installing needs a token with `read:packages` and an `.npmrc` that sends `@hazylua` to `npm.pkg.github.com` (SELF Web's README).
- **`pnpm test:browser` in SELF Web,** run by the new SELF Web workflow. It checks that the bundle draws the component page exactly as `self-web.css` does, and, for every component, every axis value and pair of values, every state and pair of states, every condition and every ground, each part's computed style in Chromium, and where it places what it holds, equals its resolved look written inline on the same markup. SELF Web's generator stops at a look property it does not draw; `enter`, `reserve` and `derive` rules are left for a later release, and nothing behaves yet.

### Changed

- **SELF Web: `data-density` on the root element no longer sets its font size.** rem is measured from the root's font size, so `font-size: var(--size-type-base)` there made every size token in rem depend on itself, and each fell back to 0px. Body takes the base size on the root; every other density scope sets it as before. Do: nothing, unless an app set the root's font size from a size token itself; then move it to body.

## [25.1.0] - 2026-12-14

The space rule is data, with named spaces for blocks and sections, and Self has its first kept implementation: SELF Web, plain HTML and CSS written from the definition.

### Added

- **The space rule is data in tokens.json,** under `$extensions` → `hazylua.self` → `space`: `between` lists the multiples of `size-space` allowed anywhere (1, 2, 3, 4, 6, 8), `inside` those allowed only within a component (0.5, 1.5). The check reads the scale from it instead of its own list, checks that the two lists are well formed, and compares STYLES.md's sentence with it. `tools/space.mjs` reads it for the check and for implementations.
- **`size-space-block` (16px) and `size-space-section` (24px),** the space between blocks and between sections, which STYLES.md stated in words only. The check fails when a named space is not a `between` multiple.
- **SELF Web, in `impl/html-css-js/`:** Self in plain HTML and CSS. `tokens.css` declares every token as a custom property, typed with `@property` where CSS has a type, with `data-mode` (`light`, `dark`, `system`) and `data-density` (`compact`, `roomy`) as scopes on any element; `fonts.css` serves the faces the components use from self-hosted files with `font-display: optional`; `base.css` sets the page's text and ground again in each scope; `utilities.css` has spacing classes for the `between` multiples only (`gap-N`, `p-N`, `px-N`, `py-N` and others on logical properties, `gap-block`, `gap-section`) and a few layout classes (`stack`, `row`, `grid`, `cols-N`). Every file is written by its `tools/generate.mjs` from the definition; it takes Self's version.
- **The check's `implementations` section** fails when a package in `impl/` differs from what its generator writes now, or a font file it names is missing. `tools/release.mjs` writes each implementation's version and files with the release; the preview's Save and the design-review app write them again after a change, as they do the resolved interfaces.

## [25.0.0] - 2026-12-14

The Composer is laid out as one box: the message on top and a toolbar row under it, with tools at the start and send at the end. Letter spacing follows type size by a stated rule.

### Breaking

- **Composer: the send button moves into a toolbar row under the message.** The field is now a column: `input` (the message, growing to eight lines, then scrolling inside the field), then the new `toolbar` row holding the new `tools` box at the inline-start and `send` at the inline-end. `send` is no longer the field's full-height end cap with a divider but a `size-control-h` square with `size-radius-ctl` corners; its fills and states are unchanged. The optional `attach` part is an icon button (`plus`, named by the new message `composer.attach`) in `tools`. The input's padding is 8 by 12 and the toolbar's 0/8 by 8. The container's anatomy no longer mentions a shadow. Do: draw the field as a column of the message and a toolbar row, put send at the toolbar's end as a square button, cap the message at eight lines with its own scroll, and add an attach button in the toolbar where the app takes files.
- **Letter spacing follows type size by a rule: `tracking-type-<step>` for every step.** tokens.json states the rule under `$extensions` → `hazylua.self` → `tracking`: `min(0, a + b·e^(c·size))` em (a −0.0254, b 0.414, c −0.1745), size in px, rounded to thousandths; `tools/tracking.mjs` writes each step's token and the check fails where one differs. Today that gives display −0.025 and title −0.007; meta, small, body and prose stay 0. `tracking-` is a new kind of token. A look's own `tracking` (labels in capitals, the wordmark) still wins. Do: set text at a type step to `letter-spacing: calc(var(--tracking-type-<step>) * 1em)`, unless its look gives its own tracking.

## [24.0.1] - 2026-12-14

A fix to how a full-height part is drawn, found on the Composer's send button.

### Changed

- **A part whose height is `fill` inside a row stretches to the row's height.** The preview and the HTML adapter drew it as 100% of a row that hugs its content, which resolves to its own content's height: when a Composer's message wrapped, its send button stayed one line tall at the field's top corner instead of being the field's full-height end cap. They now stretch it across the row, as the Composer's anatomy says. Do: draw a part that fills a row's height by stretching it (in CSS, `align-self: stretch` with no block size), not as a percentage.
- **The Composer has a "Written, wrapping" example,** a message long enough to take two lines, so the preview shows the send button beside wrapped text. The preview now draws the examples of a component that fills its width in a column as wide as the page, so their paragraphs wrap as in an app instead of widening the column.

## [24.0.0] - 2026-12-13

Desk and Room, and a new look closer to a quiet product page than an instrument panel: every region is the Desk, opaque, where the work is, or the Room around it, drawn as frosted glass; one weight, IBM Plex and Lilex, mono labels in capitals, a serif display step, blue-tinted greys and one warm brand hue.

### Breaking

- **Desk and Room replace the band rule and the edge shadows.** Parts may declare `surface: "desk"` or `"room"`: the Workbench frame's header, sidebar and footer and the Reading frame's header and aside are Room, their main regions Desk; a Menu's and a Popover's layer are Room, a Dialog, a Drawer and the Inner navigation detail layer Desk. A Room's fill is the new `color-room`; where the platform can blur, it is drawn as glass, `color-room` at `opacity-room` (0.92 light, 0.85 dark; the check derives the floor, now 0.91 and 0.76) blurring by `size-room-blur` (16). `shadow-edge`, `shadow-edge-up` and `color-shadow-edge` are removed; `shadow-pop` stays. Do: read `surface` from the manifest or the files and draw each Room as `background: color-mix(in srgb, var(--color-room) calc(var(--opacity-room) * 100%), transparent); backdrop-filter: blur(var(--size-room-blur))` inside `@supports (backdrop-filter: blur(1px))`, opaque `var(--color-room)` under `prefers-reduced-transparency: reduce`, `prefers-contrast: more` and print, and `Canvas` under forced colors; drop every `shadow-edge*` shadow and keep the hairline facing the content; let only the Desk scroll under a glass top bar.
- **One weight.** Every `weight: 600` is now 400 (the schema no longer allows 600); hierarchy comes from tone, size, face and case. Do: draw all text at 400, the wordmark's 500 aside.
- **New families.** `font-sans` is IBM Plex Sans, `font-mono` Lilex then IBM Plex Mono with ligatures off, and the new `font-display` IBM Plex Serif. Do: serve these faces with the app (for example from @fontsource) with `font-display: optional`, never from a font service, and turn ligatures off for `font-mono`.
- **Labels in mono capitals.** A text look may set `case: "upper"`; Stat labels and table headers are now `font-mono`, `size-type-meta`, in capitals with 0.06em tracking. Do: apply `text-transform: uppercase` where a look says `case: "upper"`.
- **New colors.** The primary moves to a blue hue (HCT 240), the neutrals carry chroma 4 and 8, dark mode is deeper (bg tone 2, surface 6, surface-2 14, border 15, text 89, muted 68), the danger band narrows to hues 0–20, and `color-brand-haze` darkens in light mode to keep apart from success. Do: nothing where the app takes colors from the tokens; replace any copy of the old values.
- **Rounder no more.** `size-radius-card` roomy is 4 (was 6) and `size-radius-bubble` 4 (was 6). Do: nothing where the app takes these from the tokens; replace any copy.
- **Work grid tile's `surface` axis is renamed `fill`.** Same values (`card`, `ground`, `band`); `surface` now means Desk or Room. Do: rename the pick in interfaces.
- **StatusArea's "Room" rule is now "Size"**, and the principle "Depth is a step, not a blur" is now "Desk and Room" (rule `desk-and-room`, was `depth-is-a-step`). Do: update any reference to the rule id.

### Added

- **`color-brand`.** The brand's warm hue from its own palette (source #d0660f), on about one percent of a screen, kept apart from danger and warning by the palette generator's distinct check.
- **`size-type-display`** (40, line height 1.2) in `font-display`: at most one hero title on a screen.
- **Declared decorations.** Work grid `gutter: hatched` (tiles 16 apart over hatched gutters) and Panel `stripe: brand` (a 2px `color-brand` top edge). Principle 1 now allows a decoration a component or pattern declares.
- **Condition `reduced-transparency`**, and the checks `contrast.room` and `composition.surfaces`, under the new rules `layer-surface` and `room-fallback`.
- **Axiom 1:** a web font never replaces another after first paint.

## [23.0.0] - 2026-12-13

A library of common building blocks: one-off pieces copied from a style example are gone, chat pieces move to an extension, names follow what people call them, the form choices it lacked are added, and icons come from Lucide.

### Breaking

- **Ledger card and Running total are removed.** `components/ledger-card.json` and `components/running-total.json`. They copied one style example rather than a common block. Do: show the same facts as a Panel or a Work grid tile holding a Description list, and a running total as a Table's total row.
- **The chat pieces move to an extension.** Conversation, Message, Message meta and Composer are now in `extensions/chat/components/`, and the Reading frame pattern in `extensions/chat/patterns/`, with their names unchanged; the Conversation has no `total` part. Do: read them from their new paths; tools that list `components/` or `patterns/` also list `extensions/<name>/components/` and `extensions/<name>/patterns/` (the manifest gives each file, with `extension` set).
- **Ledger is replaced by Description list.** `components/description-list.json`: a plain list of labels and values, like HTML's `<dl>`. The dotted leaders and the total row are gone (parts `lead`, `leader`, `total`, `total-lead`, `total-label`, `total-leader`, `total-value` and the message `ledger.total`); labels sit in a column as wide as the longest (part `term`), muted, and values in the sans face beside them. Do: rename `ledger` to `description-list`, drop any total or leader you placed, and set a value that is data in mono yourself, or use a Table where the figures need a total.
- **Side item is renamed Nav item.** `components/nav-item.json`, same parts and states. Do: rename `side-item` to `nav-item`.
- **Counter is folded into Field.** A Field with a limit shows its count itself: inputs `count`, `limit`, `excess`, a `countline` and `count` part, and the axis `counted` (`no`, `within`, `past`); message `field.count-past`. Do: replace a Counter beside a field with the field's own count; set `counted` and pass the inputs.
- **The What-if, Trust figures and Release notes patterns are removed.** They described one tool's screens. The estimate and data-health rule now opens the Data section of STYLES.md, and release notes are an example of the Drawer. Do: drop any `what-if`, `trust-figures` or `release-notes` pattern from interfaces; keep applying the estimate rule as text.
- **Icons are Lucide's, from `icons/catalog.json`.** Every glyph is drawn on a 24 grid from the catalog, with a fixed stroke of the new `size-icon-stroke` (1.25px) at every size, and glyph names follow Lucide: `close` is `x`, `chevron-end` is `chevron-right` and `chevron-start` is `chevron-left`, both mirrored. Icon sizes are 12, 16 and 20 (8 and 10 are now 12). Do: draw icons from the catalog's nodes (or the Lucide package of the version it pins) with `stroke-width: var(--size-icon-stroke)` and `vector-effect: non-scaling-stroke`, rename the three glyphs, and draw 8 and 10 icons at 12.

### Added

- **Checkbox.** `components/checkbox.json`: on, off or mixed (`checked`), its label part of the target, applied when the form is sent.
- **Radio and Radio group.** `components/radio.json`, `components/radio-group.json`: one choice among a few under a legend, arrow keys moving the choice.
- **Extensions.** `extensions/<name>/components/` and `extensions/<name>/patterns/` hold pieces only one kind of tool needs; names stay unique across the core and every extension. The check, manifest, query and resolver read them.
- **Icon catalog.** `icons/catalog.json` with its own `LICENSE` (ISC, MIT for Feather-derived icons), `tools/icons.mjs` to write the Lucide glyphs again from the pinned `lucide-static` version, and the check `components.icons` under the new rule `icons-from-catalog`.

### Changed

- **STYLES.md states the card radius the tokens hold:** 2 compact, 6 roomy (it said 4 and 8).

## [22.1.0] - 2026-12-09

Work grid and Work grid tile: tiles on an explicit grid with soft lines between them, for setting things side by side without stacking frames.

### Added

- **Work grid.** `components/work-grid.json`. Tiles on an explicit grid, every cell drawn, no padding inside and soft lines (`color-border` halfway into `color-surface`) between the tiles and around them. A fixed number of columns from its `columns` input, or `flow: fit` for as many columns of at least 192 as fit.
- **Work grid tile.** `components/work-grid-tile.json`. One cell of a Work grid: the card's fill (`color-surface`), no frame, 12 padding. `surface: ground` lies on `color-bg`, `surface: band` on `color-surface-2` for a header tile; `align: center` centers a single drawn thing.
- **Grid layout in a box's look.** `schemas/components.schema.json`: `columns` (a count, `{ "min": … }` or `{ "input": … }`) lays a box's children out in explicit cells, and `rule-width` and `rule-color` draw the lines between them where a gap would be. An implementation that draws boxes adds these two; nothing existing changes.

## [22.0.0] - 2026-12-09

Conversation screen: spacing, icons and padding, picked in the design-review session 2026-12-09-review-spacing-icon-sizing-and-padding.

### Breaking

- **Conversation rhythm: how far apart turns sit in the column (now 24).** `components/conversation.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **User bubble padding (now 8 block, 16 inline around 16px text).** `components/message.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Composer: band padding, field padding and the send icon (now band 8/16 with footnote 4 below, input 8/12, a 40-wide cap with a 16 arrow).** `components/composer.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Running total: icon size, its gap to the words, and the tag's padding (now a 16 icon, 6 from 13px text, padding 4/8).** `components/running-total.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Ledger card in the aside: body padding and the gaps between heading, note and ledger (now 12 all round, 8 apart, 12 under the dashed separator).** `components/ledger-card.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.

## [21.0.0] - 2026-12-09

Menus, a toggle for any number of options, a timeline and a quieter scrollbar. A Menu floats from the button or menu item it is attached to, opens submenus beside it or drills in place with a one-level way back, and gives the Reading frame's menu button something to open. Segmented becomes Self's toggle for two or more options, kept in their own order.

### Breaking

- **Segmented's options keep their order.** The parts `current` and `current-text` are gone: every option is an `option` with its `option-text`, repeated over the `options` input, which now lists every option, the chosen one included, and each option's `chosen` (`no` or `yes`) comes with its data, as a table row's tone does. Do: draw the options in the order the input gives, raise the one whose `chosen` is `yes` in its place, and rename any `current-text` words in an interface or example to `option-text`.
- **A thinner, softer scrollbar.** The thumb is 4 wide in an 8 gutter (was 6 in 10), and at rest it is `color-border-strong` mixed halfway into its ground (was full `color-border-strong`); full `color-border-strong` under the pointer, `color-text-muted` while dragged. Do: redraw every scrolling region's scrollbar with these values, the page's included.

### Added

- **Menu,** `components/menu.json`: a floating list of choices attached to its `trigger` (a Button, or a Menu item for a submenu), with arrow keys, Home and End, Escape, a press outside and focus returning to the trigger. `attach` is `below` (from a button) or `beside` (a submenu, which drills in under the container cut or on a coarse pointer); `level` `drilled` shows a header whose back control names the item drilled into, a single crumb.
- **Menu item,** `components/menu-item.json`: one choice in a Menu, with an optional icon and current value, a chevron when it `leads` to a `submenu` or `drill`s in, an `expanded` state while its submenu is open, and a `danger` tone.
- **Timeline,** `components/timeline.json`: events in time order down a hairline, each a Dot with its time in mono, a name and an optional sentence, the tone chosen per event.
- **Segmented** takes `width` `fill`, the options sharing the width of their place, and Home and End.
- **The `menu` role and the `open` and `back` actions** in `schemas/components.schema.json`.
- **STYLES.md** describes Menu, Menu item, submenus, drill-in and Timeline, and the Reading frame's menu button opens a Menu.

## [20.4.0] - 2026-12-09

Select spacing: value, chevron and edges, picked in the design-review session 2026-12-09-lets-review-select-and-menus-inner.

### Breaking

- **The select's inner spacing: today its value sits 8 from the start edge, the chevron 8 from the end edge and 8 from the value. Which spacing reads better?.** `components/text-control.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.

## [20.3.0] - 2026-12-07

Component roundedness, picked in the design-review session 2026-12-07-reviewing-general-component-roundedness-i-wanna.

### Breaking

- **Control corners (size-radius-ctl, now 4): buttons, fields, switches, segmented controls, meter bars.** `size-radius-ctl` to 2px. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Container corners at compact density (size-radius-card, now 4): panels, stats, tables, notices, dialogs in tools.** `size-radius-card` to 2px. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Container corners at roomy density (size-radius-card, now 8): panels, notices and the composer in conversation.** `size-radius-card` to 6px. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Speech bubble corners (size-radius-bubble, now 12): the user's message.** `size-radius-bubble` to 6px. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.
- **Chip shape: it is described as a pill, and STYLES.md allows full rounding for chips, but its corner is 4. Which should it be?.** `components/chip.json`. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.

## [20.2.0] - 2026-12-07

Self writes its own releases. A tool writes the tokens' values where `STYLES.md` states them, and another writes a release's version and CHANGELOG entry everywhere the check wants them, so the design-review app can commit each pick as it is made and finish a session with its release.

### Added

- **`tools/stated-values.mjs`:** finds every value `STYLES.md` states (the color table, the type table, the named sizes, durations and opacities, the card radius per density); `--write` writes the tokens' values in their place. The check's parity section now finds the statements through it.
- **`tools/release.mjs <version>`:** writes `VERSION`, the version in `tokens.json` and in every interface, the CHANGELOG entry given on standard input, the stated values, the resolved interfaces and the manifest, then runs the check. It never commits.
- **The manifest** lists both under `tools`.
- **Outside the system:** the design-review app takes a whole session from an agent, its rounds up front; commits each pick as it is made, naming the session and round; and finishes a session with a release written by `tools/release.mjs`.

## [20.1.0] - 2026-12-06

Agents can read Self and write interfaces with it without guessing. A manifest names everything the system has, a query module answers what an agent needs to ask, and the interface file carries the generation contract: a departure from a SHOULD is recorded with its reason, a requirement the system cannot meet is named instead of improvised, and the check enforces both.

### Added

- **The manifest,** `manifest.json`, and its shape, `schemas/manifest.schema.json`: name and version, the contexts (mode, density), every token by kind with its meaning, every component with its axes, values, states, grounds and slots, every pattern with its kind, purpose and regions, the rules by id and level, the schemas, the examples and the tools. `tools/manifest.mjs --write` writes it from the definitions; the check's `manifest` section fails when it is stale.
- **The query module,** `tools/query.mjs`: `get_manifest`, `get_component`, `get_pattern`, `find_patterns`, `list_tokens`, `get_rules` (with each rule's sentence from `STYLES.md`), `validate_interface`, `resolve_interface` (with a JSON Pointer to explain one value) and `read_file`, as a command and as functions. The design-review tool offers each as an MCP tool.
- **`deviations` and `unsupported` in an interface** (`schemas/interface.schema.json`): each SHOULD rule departed from, by id, with the reason; each requirement left out, with what the system lacks. The check's `interfaces.contract` refuses a deviation from a MUST, a MAY or an unknown rule.
- **An interface written by an agent,** `examples/alert-settings.interface.json`, with its resolved file: a latency alert's settings in a workbench frame, with three requirements recorded as unsupported.
- **A rejected interface** in `tools/test/fixtures/`, and tests of the manifest and the queries.
- **Outside the system:** the repository's `tools/adapters/html.mjs` draws a resolved interface as HTML and CSS, and the design-review tool takes whole screens as candidates and answers agents over MCP.

### Changed

- **The check reports a value of the wrong shape in the form closest to it among those of the same type,** so an item with a property it may not have is told so, not that it is not a string.

## [20.0.0] - 2026-12-06

Interfaces resolve to values. A resolver turns an interface into its resolved specification, every property traced to the look and token that gave it, and the check resolves every example in every mode and density: every item must lie on a ground it lists, and every color must pass on what lies under it. Patterns gain grounds and are contrast-checked, and the verdict tint becomes data.

### Breaking

- **An item must lie on a ground it lists.** The ground under a component or pattern in an interface is the nearest opaque fill above it, the page being `color-bg`; placing one on any other ground is now an unsupported combination, which 19.0.0 accepted. Do: run the check on each interface an app writes and move any item it names to a place on one of its grounds (a Stat into a `color-bg` well, not straight onto a Panel's body).
- **The Reading frame lies on `color-bg`,** not `color-surface`, so the Conversation, Message and Composer it holds are on their ground. Do: draw a reading frame's background in `color-bg`.
- **A pattern with parts lists its `grounds`** (`schemas/patterns.schema.json`). Do: a tool that reads pattern files reads `grounds` as it reads a component's.

### Added

- **The resolver,** `tools/resolve.mjs`: an interface to its resolved specification, in its own context or another (`--mode`, `--density`), or `--write` for every example. It is a function a tool can import, and it adds nothing the definitions do not hold or derive.
- **Resolved specifications,** `examples/<name>.resolved.json`, and their shape, `schemas/resolved.schema.json`: the interface's tree with every node's choices, ground and parts resolved at rest, each property with its value, token, aliases and the look that set it, and the properties each state, condition and per-row value changes.
- **`STYLES.md` §5, Resolution:** the stages from requirements to the resolved specification, and that only composition takes judgment.
- **An axis chosen per repetition** (`per` in `schemas/components.schema.json`), and **Table's per-row `tone`:** neutral, accent, success, warning or danger, each tone's row its 12% tint over `color-surface`. The Verdict table's tint is now this axis, so the check measures the text on each tinted row from the file.
- **The check's `resolution` section** (`resolution.grounds`, `resolution.contrast`, `resolution.current`) and **pattern contrast** (`patterns.contrast`): each pattern's text, slots, icons and lines on each of its grounds, in each state and condition, and the components it holds on grounds they list.
- **Tests of the resolver,** `node --test systems/self/tools/test/*.test.mjs`.

## [19.0.0] - 2026-12-06

Self can describe whole interfaces, not only style their parts. A component's open parts become slots that say what they accept, its parts declare how they act on each other, the patterns become data, and an interface is a tree of patterns and components the check validates.

### Breaking

- **The schemas move to `schemas/`.** `components.schema.json`, `rules.schema.json` and `palettes.schema.json` are now `schemas/components.schema.json`, `schemas/rules.schema.json` and `schemas/palettes.schema.json`. Do: update any path an app or tool reads them from, and a component file's `$schema` to `../schemas/components.schema.json`.
- **Panel, Dialog and Veil hold a slot named `content`, and Work area one named `result`, in place of a text part.** Each lists what it accepts: Panel takes data, controls, a work area, the composition patterns and paragraphs; Dialog takes fields, notices, ledgers, output, the Form pattern and paragraphs; Veil one region's content; Work area the result of its function. Their look is unchanged. Do: where an app read these parts as text, read them as a slot (`"type": "slot"`), and place in them only what `accepts` lists.
- **A part may be of type `slot`,** and a text look may have weight 500 with `{font-brand}`. Do: a tool that switches on a part's type handles `slot` as it handles `text` for the words an example gives it.
- **STYLES.md §7 states no values.** The measurements of the frames (the header's padding and height, the sidebar's and aside's widths, the frame's maximum width, the content's padding) are in `patterns/`. Do: read them from the pattern files.

### Added

- **The composition model,** `STYLES.md` §5: an interface is a tree of components and patterns, a component's caller fills only its slots, a pattern's regions are slots in a layout, relations are declared, and adaptation is by condition.
- **Slots** (`"type": "slot"` with `accepts` and `max`) and **relations** (`relations`, with the verbs `opens`, `closes`, `controls`, `labels`, `describes`, `updates` and `returns-focus-to`) in `schemas/components.schema.json`. Dialog, Drawer, Popover, Panel, Field, Fieldset, Notice and StatusArea state theirs.
- **Wordmark,** a component: `hazy`, `lua`, `://` and the tool's name as four runs, at the title or the meta size.
- **Table's `marks` cell,** optional, at the end of a row: a slot for a Dot, Chip, Delta, Meter, Spark, Switch or row action.
- **`patterns/`,** 16 patterns in the shape `schemas/patterns.schema.json` gives: the frames Workbench and Reading; the compositions Form, Confirmation, Preferences, Inner navigation, Verdict table, Threshold, Ranges and filters, What-if and Release notes; the behaviors Request states, Live data, Polled data, Narrow screens and Trust figures. Form and Confirmation are new; the rest were prose in §7.
- **Interfaces:** `schemas/interface.schema.json` and two examples in `examples/`, a workbench tool reviewing latency and a conversation in a reading frame.
- **The check's `composition` section** (`composition.slots`, `composition.relations`, `patterns.schema`, `interfaces.structure`): every pattern and interface against its schema, a pattern's looks limited to surfaces and the space scale, every slot's `accepts` naming what exists, and everything placed in a slot accepted there, with an interface's required slots filled.

## [18.0.0] - 2026-12-05

Every color comes from the palette generator. `palettes.json` states Self's palettes and gives each color token a palette and a tone per mode; the tones become tokens of their own, and every color role is an alias to one. Self takes the generator's defaults: the primary is the brand haze, the neutrals carry a trace of it, and the status colors are harmonized toward it within their hue bands.

### Breaking

- **Every color value changes except white.** Light / dark: `color-bg` #f3f0f1 / #0b0b0c, `color-surface` #ffffff / #171719, `color-surface-2` #e7e4e6 / #282829, `color-border` #d6d4d5 / #373738, `color-border-strong` #85868c / #78797f, `color-text` #111112 / #f0edee, `color-text-muted` #5f6166 / #a2a3a9, `color-accent` #0a111c / #f4f6ff, `color-accent-hover` #323946 / #ffffff, `color-accent-contrast` #ffffff / #0a111c, `color-brand-haze` #5a616f / #ced4e5, `color-brand-lua-fallback` #6c26d8. Do: take the new values from the token files; replace any of the old hexes an app wrote by hand with its token.
- **The status colors move 15° toward the brand haze, inside their hue bands.** `color-success` #00694e / #70c3a3 (toward teal), `color-warning` #8c5410 / #f2aa60 (toward orange), `color-danger` #b51f47 / #ff738a (toward crimson). Do: take the new values; check any illustration or asset that matched the old status colors.
- **The series colors are generated from one palette each,** so their dark values take the light value's hue and chroma: series 1 to 6 are #2877d5 #c13985 #707e02 #6250d6 #c2570c #049090 in light and #3e87e5 #e154a0 #8f9e2a #8e7fff #e06d26 #32a5a5 in dark. Do: take the new values.
- **Color roles are aliases.** In `tokens/light.json` and `tokens/dark.json` every color role's `$value` is now a reference such as `{color-palette-neutral-95}`, not a color. Do: resolve aliases when reading the token files (the resolver format already requires it), or read resolved values from `node systems/self/tools/check.mjs --json`.

### Added

- **`palettes.json` and `palettes.schema.json`:** the palette generator's config for Self, stating every palette, setting and role, with nothing left to the generator's defaults, and its shape as JSON Schema.
- **The check reads `palettes.json`** (`palettes.data`): its shape, and that every color role is an alias to the palette tone it names in each mode.
- **Palette tone tokens** in `tokens.json`, `color-palette-<palette>-<tone>`, one for each tone a color role uses, from the palettes primary, neutral, neutral-variant, danger, warning, success, series-1 to series-6 and lua.
- **A drift test** in `tools/palette-generator`: it fails when Self's token files differ from what `palettes.json` generates, when `palettes.json` has a key the generator's config does not, or when `palettes.schema.json` is not the generator's current schema. `node cli.ts --tokens ../../systems/self` writes the tokens and the schema.

## [17.0.0] - 2026-12-04

The doctrines are formalized. Both axioms are refined, the principles take in the eight doctrines and split into universal ones and Self's own, every meaning maps onto the five tones or a state, and every rule gets a level, a scope and a way to verify it, as data in `rules.json`.

### Breaking

- **Axiom 2: text outside paragraphs is centered by its capitals.** Its line is still the glyph height (a line height of 1), but within its box the band from baseline to cap height of the font actually rendered is centered, not the em box. Text in a script without capitals centers its em box. Box heights and gaps do not change. Do: place every label, value, title, control and cell by the rendered font's cap height and baseline, centered on its box's block axis, keeping box heights and gaps; remove any per-component padding nudges that did this by eye; where the platform cannot read the metrics, keep em-box centering and record why.
- **Axiom 1: what the reader causes may reflow, and keeps continuity.** Opening, closing, sorting, filtering, resizing, changing text size or zoom, turning the device, switching language, and responsive adaptation may move things; a change the reader did not cause still never does. Do: on every reflow the reader causes, keep what had focus and what they were looking at in view and in order, and lose nothing they entered.
- **Information takes the accent tone.** Do: give information Notices and Chips the accent tone, with their word.
- **Pending, unknown and unavailable are neutral, with their word.** Pending has no motion until the work runs; unknown is a word, never a blank or a dash; a whole function that is unavailable is a Work area with its hatch. Do: show these three in the neutral tone with a word from the catalog, and start motion only when the work starts.
- **Generated content outside a conversation carries a neutral Chip with a word,** such as "Generated", beside what was made. Do: add that chip, its word from the catalog, wherever an app shows model-made content outside a conversation.
- **The principles are regrouped and renumbered.** Universal: 1 Composition over decoration, 2 One meaning, one form, 3 One identity in every context, 4 Declared, never improvised, 5 Say what is true now, 6 Help the decision, 7 The baseline needs nothing, 8 No language is the default, 9 Everyone reaches everything. Self's own: 10 Quiet surfaces (was Quiet by default), 11 Depth is a step, 12 Compact and exact, 13 Data is set as data. Do: cite a rule by its id in `rules.json`, not by its number.
- **A plain statement is a MUST.** What `STYLES.md` used to soften ("avoid", "prefer", "opt-in", "may") now says SHOULD or MAY in capitals, and everything else is mandatory. Do: where the app departs from a SHOULD, record the reason next to the choice, citing the rule's id.

### Added

- **`rules.json` and `rules.schema.json`:** every axiom and principle, every SHOULD and MAY, and the measurable foundations, each with an id, a level, a scope (universal or Self's own), the idea it serves, the text in `STYLES.md` that states it, and how it is verified: by named checks, by a person running its Test, or both.
- **Two universal principles:** One identity in every context (a component keeps its role, keys, states and meaning wherever it sits) and Declared, never improvised (composition only through declared parts and axes, deterministic resolution, and a check for every rule that can be automated). Composition over decoration and semantic color integrity join principles 1 and 2.
- **A Meanings table** in Color: information, pending, unknown, unavailable and generated beside the five tones, with selected and disabled as states.
- **The check reads the rules:** the schema, that every check a rule names exists, that every quote is in `STYLES.md`, that every axiom and principle has a rule, and that every SHOULD and MAY lies in a rule of that level. It names its checks, lists them with `--json`, and adds two: no shadow token has a blur, and no type step is under 12px.

### Changed

- **`STYLES.md` is no longer called the single source of truth.** The specification is `STYLES.md` with the tokens, the component files and `rules.json`; `STYLES.md` says what each thing is for and why.

## [16.0.0] - 2026-12-04

Every component is data: the 35 components STYLES.md names beside Button each have a file in `components/`, which the check validates, resolves in every choice, state, condition and ground, and measures. STYLES.md now says what each is for and states no value a file holds. Settling what the prose left open changed a few looks.

### Breaking

- **A Chip on `color-surface-2` sits on `color-surface`,** as on a tinted row: its tint over `color-surface`, and a neutral chip plain `color-surface`. A warning or danger tint over `color-surface-2` left its label under 4.5:1. Do: on a title band, a table header or a group row, fill chips with `color-surface` and lay their tint over it.
- **A neutral Dot is `color-border-strong`.** Neutral has no color of its own. Do: draw neutral dots, and a neutral Spark, in `color-border-strong`.
- **A Spark sits only on `color-bg` or `color-surface`.** On `color-surface-2` a neutral spark falls under 3:1. Do: move sparks off `color-surface-2` fills.
- **A Counter past its limit is in the danger tone.** Do: give the counter's chip the danger tone once the count passes the limit, with the words saying by how much.
- **A flat Delta shows no glyph, and keeps its place.** Do: hide the triangle of a flat delta, keeping its width.
- **A failure Notice's close button sits at its block-start and inline-end.** Do: move it there.
- **A Drawer's only edge is the hairline facing the page,** with no rounding, and it holds a Panel whose title band stays in view. Do: remove a drawer's other borders and its radius.
- **A press outside never closes a Dialog,** which waits for its decision; Escape does. Do: close dialogs only by their actions, their close button and Escape.

### Added

- **35 component files:** Dot, Spark; Field, Fieldset, Text control, Slider, Switch, Upload, Segmented; Chip, Counter, Delta, Notice, StatusArea; Stat, Meter, Table, Chart, Ledger, Ledger card, Output; Panel, Dialog, Popover, Drawer, Veil, Work area; Tab, Tabs, Side item; Conversation, Message, Message meta, Running total, Composer. Floating layer is now the rule Dialog, Popover and Drawer share; Field, Tabs and Message are split into the pieces above.
- **The schema grows to hold them:** lines, held components (their choices, state, words, shown parts and glyph), inputs and the rules that derive a choice from them, conditions (touch, a narrow container, reduced motion, forced colors), messages, examples, extents in fractions, inputs, lines and characters, insets along an input, patterns, per-side padding and borders, per-corner radius, `overlay`, `sticky`, `anchored` and `page` positions, scroll, wrap, grow and clip, text tracking, numerals, alignment, direction and content, states on one part (`on`), and semantics for closing outside, blocking what is under and returning focus.
- **The check validates them:** every held component and its choices, inputs and derive rules, conditions, examples and messages; that a part sharing a row grows rather than fills; that layers are placed where they can be; and the contrast of every text, icon and line, compositing translucent fills.
- **Stated where the specification was silent:** values the prose left open take those of the design-system artifact's stylesheet. Panel titles are `size-type-body`, 600, and a panel may have a close button. A Dialog keeps 16 from the page's edges. A Popover's button grows to the full hit area on a coarse pointer. Tabs keep room for a focused tab's ring inside their scroll. A Composer's empty cap stays dropped under the pointer, and sending blocks a second send.

### Changed

- **STYLES.md §6 says what each component is for;** its values are in the component's file. Pulse and Hatch no longer repeat component values.

## [15.0.0] - 2026-12-03

Things in a column share an edge, as neighbors share a height and things on a line share a center.

### Breaking

- **A column of labelled values shares an edge.** In a list of labelled values (fields set in rows, settings, a control's labelled inputs, a list of names and descriptions), the labels take the width of the longest, so every value starts on one edge whatever its label's length, and numbers end on one. Until now each row sized its own label, and its value started wherever that label ended. Do: lay out every list of labelled values on shared columns (in CSS a grid whose rows are subgrids; elsewhere, size the label column to its longest label) instead of letting each row size its own.

## [14.0.0] - 2026-11-30

Button is data: its parts, measurements, colors, states, role and keys are in `components/button.json`, which the check validates, resolves in every variant, size, state and ground, and measures. Settling what the prose left open changed three of its looks.

### Breaking

- **A selected primary or danger button has an inner ring.** The `color-accent` border of the selected state vanished on their fill. They keep a transparent border and draw a 2px ring inside the edge in the button's text color (`color-accent-contrast` on primary, `color-surface` on danger). Do: draw that ring for selected primary and danger buttons instead of the accent border.
- **On `color-surface-2`, a ghost or icon button's hover strengthens its border.** Its `color-surface-2` hover fill did not show on a band of that color, such as a Panel's title band. Do: on that ground, keep the fill transparent on hover and draw the border in `color-border-strong`.
- **A busy link-variant button waves its label.** It has no border to wave. Do: run the wave across the label of a busy link, not around it.

### Added

- **Components as data.** `components.schema.json` gives the shape of a component: parts, a look per part as values and token references, axes (size, variant), states with their trigger, the WAI-ARIA state they expose and the actions they block, looks per ground, a WAI-ARIA role and keys. It states the one order a look resolves in, so every platform resolves it alike. `components/button.json` is the first component.
- **The check validates components:** the schema; every token named, with its type; every variant, size, state and ground resolving to a complete look; what an axis keeps (every variant is `size-control-h` tall); spacing on the space scale; and the contrast of every text and icon on its fill or ground, in each mode.
- **Stated where the specification was silent:** an unselected link-variant underline is 1px; an icon sits at the inline-start, before the label; an icon's contrast minimum is 3:1; a button's label never wraps and is never cut.

### Changed

- **Button's values live in its file.** STYLES.md says what Button is for and when to use each variant; its measurements and colors are in `components/button.json` alone.

## [13.0.1] - 2026-11-17

The tones are words again. No token changed.

### Changed

- **Tones are a plain vocabulary.** The 13.0.0 rename also rewrote the list of tones, which then mixed `neutral` with token names. The tones are neutral, accent, success, warning and danger; a tone's color is the token `color-<tone>`, and neutral has none of its own. The Notice's failure and the Meter's load tone name their tone the same way.

## [13.0.0] - 2026-11-17

Every token name starts with the kind of value it holds, so a name alone says what a token is. No value changed.

### Breaking

- **Token names say their kind.** A name starts with `color-`, `size-`, `line-height-`, `opacity-`, `duration-`, `ease-`, `font-` or `shadow-`, then the role. 46 tokens are renamed; `font-*`, `opacity-*`, `duration-*`, `ease-enter` and `shadow-*` keep their names. A type size's line height is `line-height-type-<step>`, no longer `type-<step>-lh`, and the shadows' colors are `color-shadow-edge` and `color-shadow-pop`. The CSS form follows: `--bg` is `--color-bg`. Do: rename every use, in code and in generated token files, by this table, then regenerate your platform's tokens.

| Was | Is |
|---|---|
| `scrim` | `color-scrim` |
| `brand-lua-fallback` | `color-brand-lua-fallback` |
| `type-meta` | `size-type-meta` |
| `type-meta-lh` | `line-height-type-meta` |
| `type-small` | `size-type-small` |
| `type-small-lh` | `line-height-type-small` |
| `type-body` | `size-type-body` |
| `type-body-lh` | `line-height-type-body` |
| `type-prose` | `size-type-prose` |
| `type-prose-lh` | `line-height-type-prose` |
| `type-title` | `size-type-title` |
| `type-title-lh` | `line-height-type-title` |
| `space` | `size-space` |
| `radius-ctl` | `size-radius-ctl` |
| `radius-bubble` | `size-radius-bubble` |
| `control-h` | `size-control-h` |
| `target-min` | `size-target-min` |
| `rail` | `size-rail` |
| `bg` | `color-bg` |
| `surface` | `color-surface` |
| `surface-2` | `color-surface-2` |
| `border` | `color-border` |
| `border-strong` | `color-border-strong` |
| `text` | `color-text` |
| `text-muted` | `color-text-muted` |
| `accent` | `color-accent` |
| `accent-hover` | `color-accent-hover` |
| `accent-contrast` | `color-accent-contrast` |
| `success` | `color-success` |
| `warning` | `color-warning` |
| `danger` | `color-danger` |
| `brand-haze` | `color-brand-haze` |
| `series-1` | `color-series-1` |
| `series-2` | `color-series-2` |
| `series-3` | `color-series-3` |
| `series-4` | `color-series-4` |
| `series-5` | `color-series-5` |
| `series-6` | `color-series-6` |
| `edge-color` | `color-shadow-edge` |
| `pop-color` | `color-shadow-pop` |
| `type-base` | `size-type-base` |
| `type-base-lh` | `line-height-type-base` |
| `radius-card` | `size-radius-card` |
| `rail-edge` | `size-rail-edge` |
| `rail-bar` | `size-rail-bar` |
| `notice-start` | `size-notice-start` |

## [12.0.1] - 2026-11-16

Self is one design system in a collection. The repository is named `designs`, and everything of Self's is in the folder `systems/self/`. No rule, token or value changed, and a release tag is still the version alone.

### Changed

- **Files moved into `systems/self/`.** `STYLES.md`, `README.md`, `CHANGELOG.md`, `VERSION`, the tokens, `brand/` and `tools/check.mjs` are there. The root holds what every system shares: the collection's `README.md`, which lists the systems, and `AGENTS.md`. A path into Self now starts with `systems/self/`, and the check runs as `node systems/self/tools/check.mjs <app-folder>`.

## [12.0.0] - 2026-11-16

The workspace holds only the definition: the specification in markdown and the tokens in JSON, in the W3C Design Tokens format. Nothing depends on a framework or a language.

### Breaking

- **Tokens are JSON.** `tokens.css` and `themes/neutral.css` are now [tokens.json](tokens.json), [tokens/](tokens) (`light.json`, `dark.json`, `compact.json`, `roomy.json`) and [tokens.resolver.json](tokens.resolver.json), in the Design Tokens format 2025.10. Names are unchanged, so `bg` is still `--bg` in CSS. Do: generate your platform's tokens from these files with any tool that reads the format, or read the JSON, and stop importing `styles/tokens.css`.
- **No reference implementation here.** `components.css`, `tailwind.css`, the React wrappers, the scenarios, the reference pages, the i18n reference and the plain modules (`chart.js`, `icons.js`, `status-area.js`, `tones.js`) are removed. The specification is the only definition of each component's look and behavior. Do: keep your own implementation in your app; to start from the old one, copy it from the tag `v8.0.0` (`git show v8.0.0:styles/components.css`), and apply 9.0.0 to 11.0.0 to it from `STYLES.md`.
- **Density tokens without CSS mechanics.** `rail-edge-mix` is gone. `rail-edge` is the width of a rail drawn as the inline-start edge, 3 at compact and 0 at roomy, where `rail-bar` (3) draws it as an inset bar. Do: draw the roomy rail's edge as the plain hairline, and the bar when `rail-bar` is above zero.
- **Files moved.** `STYLES.md`, `CHANGELOG.md`, `VERSION`, the tokens and `brand/` are at the root. `styles/README.md` and `DIFFERENCES.md` are removed; the root [README.md](README.md) says how the files fit together. The check is `node tools/check.mjs`, with no `package.json`. Do: update links and scripts that pointed into `styles/`.
- **AGENTS.md names no technology.** It no longer chooses React, Tailwind, i18next or a chart module for apps. Do: keep an app's existing choices, recorded in the app.

### Added

- `brand-lua-fallback`, the deep purple `STYLES.md` names for "lua" outside an app, is a token.
- `STYLES.md` says what "no line height" means where a platform's line box collapses at zero.

### Removed

- `/charts`, which was out of scope and did not follow the system.
- The working notes of the 5.0.0 consolidation, which were never committed.

## [11.0.0] - 2026-11-12

Dotted edges and leaders become round dots, slightly heavier, so they never read as dashed.

### Breaking

- **Round dots.** Every dotted edge (`.upload`, `.ledger-card`, `.output`) is drawn as round dots 1.5 across and 4 apart in `border-strong`, following the corner radius. The element keeps a 1px transparent border, and the dots are a masked `::before`. The platform's `dotted` border style is no longer used. Do: replace any `border-style: dotted` of your own with the same treatment, and don't use `::before` on these three components.
- **Leaders sit in the middle.** A ledger leader is centered on the label's text box (`align-items: center`), not on the baseline, and drawn with the same dots. Do: re-check any copy of `.ledger__label` you keep.
- **Output scrolls inside.** `.output` holds a `.output__text` that scrolls and takes focus, so the dotted frame stays put while you scroll. Do: in plain HTML, wrap the output's text in `<span class="output__text" tabindex="0">` and drop `tabindex` from `<output>`.
- **Ledger card clips nothing.** `.ledger-card` drops `overflow: hidden`; its rail rounds its own top corners. Do: if you relied on the card clipping its content, clip it yourself.

## [10.1.0] - 2026-11-12

A slider thumb with a truly transparent ring.

### Changed

- **Slider thumb ring.** Once script runs, the `Slider` wrapper sets `data-live` and `--value` (0 to 1) on `.slider`. The thumb's 2px ring turns transparent, and the track, drawn on `.slider::before`, is masked away for the thumb's width, so the ring shows the real background (a hatch, a band, a tint) instead of a `surface` stand-in. Without script the ring stays `surface`. Plain HTML can opt in by setting both attributes and updating `--value` on `input`.

## [10.0.0] - 2026-11-12

A tight glow, and hatching in the color it crosses.

### Breaking

- **Glow hugs its edge.** A 1px ring at 50% plus a 2px blur spread 1px at 30% (was a 14px blur); breathing peaks at a 1px ring at 70% and a 3px blur spread 2px at 40% (was 20px). No glow reaches further than 4px. Do: remove any wide glow or blurred halo of your own, and re-check elements that relied on the old haze to stand out.
- **Meter stripes are a shade of the fill.** The hatch on `.meter__fill` is its tone mixed 32% toward `surface`, instead of `accent-contrast` at 22%: paler in light mode, deeper in dark. Do: drop any override of the meter's stripe color.
- **Work area hatch is a shade of `bg`.** `bg` mixed 12% toward `text`, opaque, instead of `currentColor` at 9%. Do: if you set `color` on a `.work-area` to tint its hatch, remove it.

## [9.0.0] - 2026-11-12

The minimum padding now covers every mark, not just text.

### Breaking

- **Nothing runs tangent to a frame.** The minimum padding (6 on the block axis, 8 inline) applies to icons, glyphs, chevrons and close marks as well as text, and two marks side by side in one frame keep 8 between them. Do: check your own containers and controls for icons or marks closer than that to their edge, and raise the padding.
- **Select draws its own chevron.** `select.input` sets `appearance: none` and paints an 8-wide chevron in `text-muted` (`text` on hover), 8 from the inline-end edge, with 24 of end padding so the value truncates 8 before it. It mirrors under RTL and falls back to the platform arrow under forced colors. The platform's list is unchanged. Do: remove any arrow or end padding you added to selects yourself.

## [8.0.0] - 2026-11-09

One scrollbar for every scrolling region.

### Breaking

- **One scrollbar, always.** `components.css` styles every scrollbar, the page included: no arrows, no visible track, a fully rounded thumb 6 wide in a 10 gutter, `border-strong`, `text-muted` under the pointer. Chromium drops it on any element that sets `scrollbar-width` or `scrollbar-color`. Do: remove your own scrollbar styles and every `scrollbar-width` and `scrollbar-color`; `npm test` now reports them.

## [7.0.0] - 2026-11-06

Containers get room to breathe again, after 6.0.0 removed the line height they were relying on.

### Breaking

- **Minimum padding.** Text in a container with a visible edge or fill sits at least 6 from its block edges and 8 from its inline edges. Do: raise the padding of your own containers below that.
- **Visible changes.** The workbench footer's padding is 16 by 8. Table cells are 12 by 8, or 8 by 6 when tight. A message in a StatusArea is padded 12 by 6, so the area is about 33 tall for one line and 52 for two. A running total is padded 8 by 6. Do: re-check any layout that depends on these heights.
- **An empty StatusArea's edge** is a solid `border` hairline, the same frame a work area has, instead of a dotted `border-strong` one. Do: update any copy of `.status-area` you keep.

## [6.0.0] - 2026-11-06

Two axioms, which outrank every other rule: nothing shifts, and text outside paragraphs has no line height.

### Breaking

- **Nothing shifts.** Adding content to a screen or container may not move what is there. A failure Notice no longer sits above a region and pushes it. Do: wrap the region in `Veil` and pass the Notice as `notice`, or reserve its place; test with a `layout-shift` `PerformanceObserver`.
- **No line height outside paragraphs.** `body` is `line-height: 1`; `p` and paragraph components keep `--type-*-lh`; `data-density` no longer sets a line height. Do: set `line-height` on your own running text that is not in a `p`, give stacked text a `gap`, and re-check your screens, because rows and tiles are shorter.
- **Tailwind's `text-*` utilities set only the size.** Do: remove any reliance on them for line height.
- **StatusArea's markup.** A message is now one element, `.status-area__message`, holding the text, time and close button, with `data-tone` on it; `.status-area__line` and `data-filled` are gone. `post()` takes `closeLabel` and `closeAction`. A long message scrolls inside itself instead of growing the area. Do: update plain HTML from `pages/html-first.html`, and pass `closeLabel` to `post()`.
- **`Preferences`'s Apply button** is in `<noscript>`, so hydration removes nothing. Do: do the same for any control that exists only without script.

### Added

- `Veil` and `.veil`: covers a region while its content changes under it, with a word or a Notice.
- `Table`'s `fixed` holds the columns still for values that change on screen. `Freshness` keeps the width of its longer form.
- `.reserved` keeps a place for something not showing, and `.swap` keeps a label at the width of its longest form. `Connection` and `CopyButton` use `.swap`.
- The lighter hatch on an empty StatusArea: text color at 5%, inside a dotted edge.
- A field's error line is kept: `.error` has a minimum of one line, so render it empty until there is an error.
- `scrollbar-gutter: stable` on the workbench's main region.

### Changed

- `copy.failed` is short ("Copy failed"), because the button keeps the width of its longest label.
- A mismatched data version goes in a StatusArea.

## [5.1.0] - 2026-11-06

StatusArea: a small notice board that is usually empty and holds at most one message.

### Added

- `StatusArea` in `react/components.jsx` and `.status-area` in `components.css`. A message stays until it is replaced or wiped, with no queue, history or timer. It arrives by `wipe` by default, or by `roll`, `fade`, `words` or `cut`.
- `common/status-area.js`: the same behavior for any framework or a plain page, with `STATUS_ANIMATIONS` and `DEFAULT_STATUS_ANIMATION`.
- `runs(key, values)` from `useI18n()`: a catalog message as plain runs, for a plain module to draw.
- Catalog keys `status.close` and `infra.status.*`. The `Infra` scenario and `pages/html-first.html` show the component in their footers.

### Changed

- `STYLES.md`'s motion rule allows a StatusArea's named animations, within `duration-enter`. Nothing an app already does is affected.

## [5.0.0] - 2026-11-06

The consolidation. `STYLES.md` is now the one technology-agnostic specification, with 3 ideas, 10 principles with tests, foundations, 28 components and the patterns. Plain CSS is the one source of the look: `tokens.css` holds the tokens, `components.css` the look, and `tailwind.css` only maps tokens. React components are thin wrappers. The two categories are one system at two densities.

### Breaking

- **Files moved.** `common/examples.jsx`, `utility-apps/examples.jsx` and `conversational/examples.jsx` are one file, `react/components.jsx`. Scenarios are in `scenarios/`, reference pages and `live-socket.js` in `pages/`. Category READMEs and doctrines are gone (read them at the tag `v4.1.0`). Do: update imports and links; read `STYLES.md` and `styles/README.md`.
- **CSS split, Tailwind without Preflight.** `tokens.css` no longer holds a Tailwind theme, components or a base layer. Do: use the import block in `styles/README.md` ("Tailwind"), which imports `tokens.css`, `components.css` and `tailwind.css`. Plain pages link `tokens.css` and `components.css`.
- **Components are classes and attributes.** Wrappers no longer emit Tailwind strings. Exports `focusRing`, `focus`, `peerFocusRing`, `control`, `TouchTarget`, `panelHeader`, `rails`, `leader` are gone. Do: remove their uses; focus and the hit area come from `components.css`. A custom look is a variant in `components.css`.
- **Renames.** `AppShell` is `Workbench`, `ChatHeader` is `ReadingHeader`, `NavItem` is `SideItem`, `SessionCounter` is `RunningTotal`. Do: rename them.
- **Merges.** `ErrorBlock` and `ErrorNotice` are `Notice` with `failure`; the two `Notice` components are one. `DataCard` is `Panel` with `tone`, `status` and `enter`. `OutlineButton` is `Button`. `CellBar` is exported. Do: replace them; a Notice's default tone stays `warning`.
- **`Table`'s `compact` is `tight`.** Do: rename the prop.
- **Tokens renamed or removed.** `--text-meta` and the other sizes are `--type-*`, with `--type-*-lh`; `--edge-shadow`, `--edge-shadow-up`, `--pop-shadow` are `--shadow-edge`, `--shadow-edge-up`, `--shadow-pop`; `--opacity-stale` is `--opacity-faded`, and `--opacity-disabled` is new. `--focus` (use `--accent`), `--radius-sm` (use `--radius-ctl`), `--rail-strong` (use `--rail`), `--hatch` and `--meter-cap` are gone. `--spacing` comes from `--space`. Do: rename them in app CSS. Utilities `text-small`, `bg-surface`, `rounded-ctl` and the like keep their names, except `rounded-sm`, `outline-focus` and every default `md:`-style breakpoint: only `lg:` exists.
- **Themes.** A theme is one `light-dark()` per color, in one block. Do: rewrite any theme from `themes/_template.css`.
- **Dark band.** `data-band="dark"` is `data-mode="dark"`, on the root or any region. `Workbench band="dark"` stays. Do: rename the attribute.
- **Density.** Conversation screens set `data-density="roomy"`, and `--radius-card` is 4 by default, 8 only in that scope. Do: set the attribute on a conversation's frame.
- **Glow.** `data-glow="pulse"` is `data-glow-breathe`, beside a tone. `.pulse-dot` is `Dot` with `pulse`. Do: rename them.
- **Browser floor** is Baseline January 2025. Do: check that your audience is on it.
- **Visible changes.** Disabled controls at 55%. Icon buttons 28, with a 40 hit area on touch and at least 12 apart. 3px corners become 4. One 3px rail. Failure blocks gain a 12% tint and a full `danger` border. Notice text at 13, padding 8. Composer input padding 12. Text fields 40 tall on touch, with buttons in their row stretching to match. Panels, tiles and floating layers follow density. Compact failure padding 8. Table headers 600. Do: re-check your screens.

### Added

- `STYLES.md` holds every token value and component value, including ones that existed only in code. `npm test` checks the token values against the code (`checks/parity.mjs`).
- `Ledger`, `Meter`'s `cell`, `data-density`, `.faded`, `.well`, `common/tones.js`. Forced-colors rules for selection, Switch, Meter, Dot and rails.
- Pressed state: the hover look, with no motion.
- `styles/README.md` lists what the specification holds that is not built yet.

### Fixed

- The meter's hatching is back; it was invisible on an accent fill since 4.0.0.
- A busy button keeps its 40px hit area on touch, because the wave border moved to `::before`.
- Tab rows and tables do not start a vertical scroll from a hit area.
- Tabbing to the composer's send button shows one ring.
- Plain pages and Tailwind pages render bare elements alike.

## [4.1.0] - 2026-11-04

"Data and decisions": what a screen needs to help someone decide from dense numbers (STYLES.md, utility-apps/doctrines.md). Patterns suggested by ScarabEV and written under this system's rules; DIFFERENCES.md lists what was not taken. Everything here is an addition: no app has to change anything, and each rule applies only to a screen that shows the piece it names.

### Added

- **Charts.** `Chart` (a line chart of plain HTML and SVG that the server can draw, with a caption, a table twin in `details`, end labels, gaps for missing data, dashed series for projections, and a crosshair and tooltip on pointer and keyboard when script runs) and `SeriesKey`. `common/chart.js` holds the geometry in plain functions. No chart library.
- **Series colors.** `--series-1` to `--series-6` in the theme: their own palette, avoiding green, amber and red. `data-series` picks one. `themes/check.mjs` validates them (3:1 on the surfaces, neighbors apart for color-blind readers). A custom theme without them gets a warning and its charts fall back to the accent.
- **Sparklines.** `Spark` and `Trend` (a sparkline with its signed change, in one tone). `Market` shows them in its watchlist.
- **Verdict rows.** `Dot`, and `rowProps` on `Table` to set `data-tone` on a row (a 12% tint). A chip on a tinted row sits on `--surface`.
- **Table.** `groups` (rows grouped under a header with a count and a rollup, collapsing through a checkbox), `caption`, `sort` with `sortHref` and `onSort` on a column (`aria-sort`, an SVG arrow), and `short` and `secondary` on a column for narrow tables. All optional.
- **Controls.** `Slider` (native range with a recommended marker), `Switch` (native checkbox with `role="switch"`), `Upload` (native file input). `data-slot` values `slider`, `upload` and `switch`.
- **Trust in a number.** `Estimate`, `Help` (a native popover), `Freshness` and `format.ago`. `Stat` takes `empty`: a tile with no value that gives the next step.
- **Limits and output.** `Counter`, `Output`, `CopyButton`.
- **Navigation.** `Tabs`, `Tab`, `SegmentedLinks`. `VersionChip`, `Drawer` (a native popover at the inline-end edge), `Release`. `AppShell` takes `tabs` and `badge`.
- **Narrow screens.** `Compact` (a long and a short form, by container width). `AppShell`'s header is a size container.
- **Dark band.** `AppShell band="dark"` and `data-band="dark"`: a header that stays dark in light mode. A theme offers it with a `[data-band]` block, which `check.mjs` compares with its dark values.
- `useEnhanced()`. Icons `chevronDown`, `arrowUp`, `arrowDown`, `help`. Catalog keys `chart.table`, `range.label`, `sort.*`, `table.groupToggle`, `table.date`, `table.trend`, `estimate.*`, `fresh.*`, `limit.*`, `copy.*`, `upload.loaded`, `release.*`, `rightsize.*`.
- The `Rightsize` scenario, and `utility-apps/decisions.html`, the plain-HTML reference for all of the above, with no script on the page.

### Changed

- **Fixed: a chip with a rich message lost its spaces** ("3to retire"), because each run was its own flex item. `Chip` wraps its content in one `span`. `devops.reviewCount` was affected.
- **Fixed: icons ignored their size.** The `[data-slot="icon"]` rule forced 16px over `Icon`'s `width` and `height`, so the 10px icons beside small data (`Delta`) drew at 16px. The rule now applies only to an icon with no stated size, as in plain HTML.
- `themes/check.mjs` also checks text on a row tinted by its verdict.

## [4.0.0] - 2026-11-02

Components now follow Tailwind Catalyst's conventions while keeping this system's look (STYLES.md "Component conventions (after Catalyst)", AGENTS.md "Components"): one element per component, `data-slot` composition, `className` merged last with `cx`, one `Link` seam, variant colors as CSS variables, one focus ring, `TouchTarget`, split `variant`/`size`. Hover and focus stay native CSS (no Headless UI), so nothing needs script.

### Breaking

- **Tones are `neutral | accent | success | warning | danger` everywhere** (`TONES`). `Chip`'s `active` is now `accent`, `Delta`'s `muted` is now `neutral`. Do: replace `tone="active"` with `tone="accent"` and `tone="muted"` with `tone="neutral"`.
- **`glow` is a tone name or empty, never a boolean** (components and `data-glow`). Do: replace `glow` / `glow={true}` with `glow="accent"` (or the tone the halo should carry) and `data-glow=""` with `data-glow="accent"`.
- **`Button` splits `variant` and `size`.** Variants are `primary | secondary | danger | ghost | link | icon`; sizes are `md` (default) and `sm`. The `small` variant is gone, and every variant is at least `--control-h` (28px) tall. Do: replace `variant="small"` with `size="sm"` (secondary is the default variant); give icon-only buttons `variant="icon"` and an `aria-label`; pass `href` to get a link instead of wrapping a button in `<a>`.
- **`--ease-out` is renamed `--ease-enter`**, so Tailwind's `ease-out` keeps its standard curve. Do: replace `var(--ease-out)` with `var(--ease-enter)`.
- **Tailwind's default `--radius-*`, `--shadow-*`, `--inset-shadow-*`, `--drop-shadow-*` and `--text-shadow-*` scales are reset**; only the system's radii (`rounded-sm`, `rounded-ctl`, `rounded-card`, `rounded-bubble`, `rounded-full`) and hard shadows (`shadow-edge`, `shadow-edge-up`) exist. Do: replace `rounded`, `rounded-md`, `rounded-lg`, `shadow`, `shadow-md` and similar with the system's names.
- **`--brand-haze` moves into the themes** and its light value is now `#5b6270` (4.5:1 on `--bg`, `--surface` and `--surface-2`). Do: a custom theme must define `--brand-haze` in both modes (see `themes/_template.css`); remove any override of it from `tokens.css`.
- **`Mono` and the `<m>` tag render a `<span dir="ltr">`**, not `<code>`. Do: update selectors and tests that look for `code` inside messages or `Mono`.
- **Counts, ages and percentiles in messages are wrapped in `<m>`**, and those messages render with `rich()`. Do: render `usage.tokens`, `usage.session`, `devops.reviewCount`, `devops.reviewMeta`, `live.stat.latency`, `range.lastHours`, `version.label` and `html.failureBody` with `rich()`; `npm test` reports any `t()` left on a tagged message.
- **Catalog keys renamed or merged.** `live.error.body` and `live.error.hint` are one plural message, `live.error.detail`; `devops.incident` is `devops.incidentSummary` (with `{{title}}`); `devops.window` is replaced by the plural `range.lastHours`; `live.schema` and `live.schemaMismatch` take an already tagged version (`version.label`). Do: update the keys you copied, and run `npm test`.
- **`DataCard` takes `status`** (the chip's text) instead of `state`. Do: rename the prop.
- **`Composer` is a form**: it takes `action` (required for HTML first), `method` (default `post`) and `name` (default `message`) and sends without script; the send button is never disabled in the server HTML. Do: pass the endpoint as `action` and handle the POST on the server.
- **`Notice` (utility) has a border, a radius and a `--rail` edge**; `ErrorNotice` (conversational) takes a `tone` prop instead of a class override. Do: remove class overrides that drew these.
- **Field spacing lives in `tokens.css` under `[data-slot]`** (label to control 6px, label to description 2px, control to description or error 6px, field group 16px). Do: build fields from `Field`, `Label`, `Description`, `ErrorMessage`, `Input`, `Select`, `Textarea`, `Fieldset`, `Legend` and `FieldGroup`, or mark plain HTML with the same `data-slot` values, and remove margins between those parts.

### Added

- `common/examples.jsx`: `cx`, `focusRing` (and `peerFocusRing`), `control`, `TouchTarget`, `Link`, `TONES`, `LOAD_MARKS` and `loadTone(ratio)`, `Heading` and `Subheading` (with `level`), `panelHeader`, and the field family. Every component takes `className` (appended last) and spreads other props.
- Tokens: `--control-h` (28px), `--rail` (3px), `--rail-strong` (4px), `--opacity-stale`, `--hatch`, `--meter-cap`, `shadow-edge-up`. Write a rail as `border-s-(length:--rail)`; a bare variable after `border-s-` is read as a color.
- `AppShell` and `ChatHeader` take `homeHref`; `ChatHeader` takes `menu` (a native `<details>` menu, used for Preferences on phones); `ErrorBlock`, `Panel` and `LedgerCard` take `level`.
- `Preferences` is a POST form that works without script (an Apply button shows until script runs); the pseudo-locale is offered only in development.
- i18n core: `format.timestamp` (24-hour technical times), `format.list`, `format.relative`, `format.date`, `format.compare`; `react.jsx` has a server snapshot for rendering on the server.
- Catalog keys: `noscript.notice`, `value.none`, `version.label`, `composer.label`, `prefs.apply`, `filter.*`, `range.lastHours`, `action.retrying`, `live.stat.capacity`, `html.*` for the plain-HTML page. pt-BR has the CLDR `_many` form for every plural.
- `npm test` at the root (`package.json`, `styles/checks/`): catalog parity and plurals, placeholders and tags, keys used by components, physical utilities, Unicode icons, black and white utilities, hex colors in JSX, tone names, the theme contrast check and the version check. `check-version.mjs` prints Breaking items first and requires "Do:" on each.

### Changed

- Tables set `scope="col"` and wrap cell values in `bdi`, so Arabic cells line up with their headers.
- Technical times (log lines, events, trades) use `format.timestamp`; times people read use `format.time`.
- The conversational send button is 48px wide with every pointer; header icons are 16px.
- `.work-area[data-ready]` resets `place-items`, so a live function fills its area.
- Docs: STYLES.md "Component conventions (after Catalyst)", AGENTS.md "Components", and the drift between docs and code fixed (title size, meter height, tints, focus offsets, brand values).

## [3.1.0] - 2026-11-01

### Added

- **The `hazylua://` wordmark** (STYLES.md "Branding", AGENTS.md "Branding", `brand/README.md`): the owner's handle written as a protocol, followed by the tool's name. "hazy" and "://" use `--brand-haze`, "lua" uses the theme's `--accent`, the name uses `--text`; Ubuntu 500 through `--font-brand`; text, never an image; not translated, not mirrored. Do: show it at the inline-start of every app's header (`.brand` markup in `brand/README.md`, or `Brand` from `common/examples.jsx`) and self-host Ubuntu. Existing apps are not out of date until they next touch their header.
- `brand/hazylua-logo.svg`: the standalone, editable wordmark (live text, transparent background).
- `--brand-haze` (`#d1d5db` on dark, `#6b7280` on light), `--font-brand` and the `.brand`, `.brand__hazy`, `.brand__lua`, `.brand__proto`, `.brand__name` rules in `tokens.css`.
- `Brand` in `common/examples.jsx`; `AppShell` and `ChatHeader` take a `brand` prop (the tool's name).

### Changed

- `AppShell`'s page title is now 14px/600 after the wordmark and a divider (it was an 18px title); `ChatHeader` stacks the wordmark above the conversation title.

## [3.0.0] - 2026-11-01

### Breaking

- **The `teal-warm` theme is removed** (`themes/teal-warm.css`, its import, the `theme.tealWarm` catalog key and the picker option). `neutral` is the only palette. Do: delete `data-theme="teal-warm"`; the app takes the neutral palette. An app that wants the warm look must define its own theme from `themes/_template.css`. The theme picker is hidden while there is one palette.
- **Unicode icon-characters are forbidden** (menu, new, close, send, counter and the change triangles were glyphs). Do: replace every Unicode icon-character with an SVG from `common/icons.js` (`Icon`) or remove it.
- **`Delta` draws an SVG icon**, not a `▲`/`▼` glyph; its props are unchanged. Do: nothing for callers; remove any copy of the old glyph markup.
- **`LedgerCard` has no fill and a dotted border** (it was `--bg` with a solid border), with dotted leaders from label to value. Do: remove wrappers that assumed a filled card; expect no background colour.
- **`Composer`: the send button is the field's end cap** (full height, one divider, 48px wide) instead of a 36px inset square; the disabled state is `surface-2` with a muted icon instead of 40% opacity. Do: replace copies of the old markup; the props are unchanged.
- **`Meter` is 8px and hatched** (it was a flat 6px bar). Do: adjust any layout that assumed 6px height; use `marks`, `caption`, `display` and `glow` if wanted.
- **`Connection` markup changed**: a pulsing dot (`.pulse-dot`) and a centered 20px line. Do: nothing for callers.
- **A same-color box must have a dotted border** (new rule in STYLES.md and DNA #15). Do: audit boxes that share their background and give them `border-dotted border-border-strong`.
- **Panel no longer clips with `overflow-hidden` on the section** (the body clips instead, so a waving border and glow can show). Do: if you styled the section's overflow, move it to the body.

### Added

- `common/icons.js` and `Icon`; rule "never a Unicode character as an icon".
- Motion and glow options in `tokens.css`: `.pulse-dot`, `.wave-text`, `.wave-border`, `[data-glow]` (accent, success, warning, danger, pulse). Props: `loading` on `Button`, `Panel` and `Stat`; `glow` on `Button`, `Chip`, `Panel`, `Stat` and `Meter`; `tone` on `Stat`.
- Rules: text has hierarchy and accent; things on one line share a vertical center; pulses mark live state; a waving pulse marks loading; glow is an opt-in flair.
- `Meter` options `caption`, `display`, `marks`, `glow`.
- Versioning: `VERSION`, this changelog, `--ds-version`, `check-version.mjs` and the `DESIGN_SYSTEM_VERSION` rule.

### Changed

- `Preferences` hides the theme picker until there is more than one palette.
- `ErrorBlock`, `ErrorNotice` close buttons use the SVG close icon.

## [2.1.0] - 2026-11-01

### Added

- **HTML first, script second** (STYLES.md, AGENTS.md, DNA #13): serve plain HTML wherever possible; keep pages usable with scripting disabled; show a localized "JavaScript is needed" message in the function's own container.
- `.work-area` and `.work-area__notice` in `tokens.css` (a hatched working area, plain CSS) and the reference page `utility-apps/html-first.html`.

## [2.0.0] - 2026-11-01

### Breaking

- **Radii are smaller**: `--radius-sm` 4→3px, `--radius-ctl` 6→4px, `--radius-card` 12→8px, `--radius-bubble` 20→12px; pills only for chips and dots. Do: remove `rounded-full` from buttons, fields and cards.
- **Shadows are hard**: `--pop-shadow` was a blurred `0 6px 20px`, now a hard `0 3px 0`; a new `--edge-shadow` (`shadow-edge`) sits under header bands. Do: drop any blurred shadow of your own and use the two tokens.
- **Surface steps are wider** in both palettes (`--bg`, `--surface`, `--surface-2`, `--border`) and the light state colours were darkened. Do: replace hard-coded copies of the old values with the tokens; `check.mjs` now also fails palettes whose bands would blend.
- **Bands never blend into content**: in conversation the header and message field are `--bg` bands over a `--surface` conversation. Do: move those bands to `--bg`.
- **Renamed components**: `PillButton` → `OutlineButton`, `SessionPill` → `SessionCounter`, `Header` → `ChatHeader`; `Segmented` and `useThemeAttributes` moved to `common/examples.jsx`. Do: rename the imports.
- **Buttons are lighter**: `px-3 py-1` (outline buttons `px-2.5 py-1`), secondary hover goes to `--border-strong` (was `--accent`), the composer field is card-radius with a square send button, header icon buttons are squares. Do: replace copies of the old classes.
- **Technical text must be monospaced** (new rule). Do: set ids, numbers, hosts, paths, times and codes in `font-mono` (`Mono`, `mono` table columns, `<m>` in catalog messages).
- **Catalog keys removed** with the old demos (`card.state.fight`, `table.damage`, `chat.user1`, `chat.assistant1`, `error.gameFolder`, `notice.versionMismatch`, …). Do: replace with your own keys.
- **`DataCard` takes `columns` and `rows`** instead of fixed game columns. Do: pass `columns` (key, label, alignment) and `rows` (objects with an `id` and one field per column key) where the card listed game data.

### Added

- `Mono`, `Delta`, `Stat`, `Meter`, `Panel`, `Table`, `AppShell`, `MetaMessage`, `Preferences` and the `<m>` catalog tag.
- Five scenarios: live WebSocket telemetry (with `live-socket.js`), chat with meta-information, DevOps, infra and stock exchange.
- `format` additions: `decimal`, `signed`, `signedPercent`, `percent`, `currency`, `unit`, `time`.
- Rules: shadows are hard; light rounding and padding; quiet borders.

## [1.0.0] - 2026-11-01

### Added

- The first version: `STYLES.md` and `AGENTS.md` directives; `/styles` with `tokens.css`, the `neutral` and `teal-warm` themes (light and dark), the contrast checker, the `utility-apps` and `conversational` categories with doctrines and examples, the i18next wrapper and catalogs (English, Portuguese, Arabic, pseudo-locale), and `DIFFERENCES.md`.
