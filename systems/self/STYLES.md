# Design specification

The visual and behavioral identity of hazylua's tools. The specification is this file together with its data: the tokens, the component files in [components/](components) and the rules in [rules.json](rules.json). This file says what each thing is for and why; the data holds every value. It names no technology and holds on any platform; an implementation translates it and changes nothing in it.

**Levels.** MUST, SHOULD and MAY mean what [BCP 14](https://www.rfc-editor.org/info/bcp14) says, and only in capitals. A plain statement here is a MUST; a recommendation says SHOULD, and a free choice says MAY. A conforming implementation never breaks a MUST and breaks a SHOULD only with a recorded reason. Each axiom and principle is either **universal**, holding for any interface built this way, or **Self's own**, this system's style; [rules.json](rules.json) gives every rule's level, scope and how it is verified: by a named check, or by a person running its *Test*.

Names in `code` are design tokens, whose values are in [tokens.json](tokens.json) and the files [tokens.resolver.json](tokens.resolver.json) combines with it ([README](README.md)). A token's name starts with the kind of value it holds, `color-`, `size-`, `line-height-`, `tracking-`, `opacity-`, `duration-`, `ease-`, `font-` or `shadow-`, and the rest names its role; a type size `size-type-<step>` has its paragraph line height in `line-height-type-<step>`, and its letter spacing, in em, in `tracking-type-<step>`. A new token is named the same way. Sizes are device-independent pixels.

## Summary

This system makes sleek, dense working tools that look like precise instruments and tell the truth. Two surfaces give it its shape: the Desk, opaque, where the work is read and changed, and the Room around it, the bars, sidebars and menus, drawn as frosted glass. Blue-tinted near-neutral greys, hairlines, light rounding, one weight, mono labels in capitals, a serif for the one hero title and five tones give it its look, with ink as the only interaction accent and one warm brand hue on about one percent of a screen. It is one style at two densities, compact for tools and roomy for conversation. Two axioms outrank everything else: nothing shifts that the reader did not move, and text outside paragraphs is centered by its capitals, with no line height of its own.

## 1. Philosophy

- **Exact.** It looks like a precise instrument: flat, crisp, dense, with every edge and number deliberate.
- **Honest.** It never claims more than it knows, about state, progress, freshness, certainty or failure.
- **Unassuming.** It assumes nothing about the reader's software, language, direction, pointer, motion preference or screen.

## 2. Axioms

They hold everywhere and outrank every other rule here.

1. **Nothing shifts.** A change the reader did not cause never moves what is already on a screen or in a container: content or information arriving, a message, a failure, a loading or passing state, anything on a timer. Nothing is pushed, nothing overflows, no scrollbar appears. New content arrives in one of four ways. Its place is **reserved** before it exists. A **Veil** covers the region to say a change is coming, and the change happens under it. The region is **cleared** first, and the new content takes the cleared space. Or it **floats** above, as a floating layer does. A label that changes keeps the width of its longest form, and a scrolling region keeps room for its scrollbar. A web font never replaces another after first paint. Two things can grow, because nothing the reader is looking at moves: the end of a stream, and something the reader opens on purpose. What the reader does can move things: opening, closing, sorting or filtering, resizing the window, changing the text size or zoom, turning the device, switching the language. So can responsive adaptation at the window breakpoint and the container cut. That reflow keeps continuity: what the reader was looking at, and what has focus, stays in view and in its order, and nothing they entered is lost. *Test: trigger every message, failure and state change on a screen; nothing else on it changes position or size. Then resize the window and double the text size; what had focus is still in view.*
2. **Text outside paragraphs is centered by its capitals.** A label, value, title, control or cell adds no space above or below its text: its line is exactly the glyph height, a line height of 1, and the container sets the space around it. In that space the text is placed by the metrics of the font actually rendered: the band from its baseline to its cap height is centered on the container's block axis, whatever letters the text holds and whatever the font's ascent and descent, so capitals sit in the optical middle. Text in a script without capitals centers its em box instead. Box heights and gaps are measured as before, from the line of height 1, and stacked text is separated by a set gap, not by leading. Optical correction comes from the font's metrics alone, never from a nudge in one component's padding. Only a paragraph, running text meant to wrap, keeps the line height of its type step. A platform that cannot read the rendered font's metrics centers the em box and records why. *Test: set a Chip, a Button and a Stat value side by side, in two fonts; in each box the capitals are centered, and no gap between stacked text depends on a font's line height.*

## 3. Principles

Universal principles hold for any interface built this way. Self's own principles are this system's style: another system could choose differently and still follow the universal ones. Each sits under the idea of the Philosophy it serves.

### Universal

**Exact**

1. **Composition over decoration.** Distinction comes from hierarchy, alignment, spacing, type, contrast and the steps between surfaces. Every mark stands for data or an action, except a decoration the system declares: a component's or pattern's own choice that offsets a technical look, named in its file, never added by a screen. *Test: every decoration on a screen is a declared choice; remove an undeclared one and nothing is lost.*
2. **One meaning, one form.** A closed vocabulary: five tones carry every meaning (Color, Meanings), with one focus ring and one rule for selection. A tone means the same in every theme, mode and component, and harmonizing a color never changes what it means. Equivalent things look equivalent, and color is never alone. *Test: cover the color; the state is still readable.*
3. **One identity in every context.** A component keeps its role, keys, states and meaning in every container, on every ground and at every density. Its look adapts to where it sits only as its file declares. *Test: put a component on each of its grounds and at both densities; its name, role, keys and states do not change.*
4. **Declared, never improvised.** Components compose only through their documented parts, axes, states, grounds and conditions; any other look is a new definition, never an override. The same definitions, version and inputs resolve to the same values everywhere, and every measurable rule has a check wherever one can be automated. *Test: every look on a screen can be traced to a choice its component's file declares.*

**Honest**

5. **Say what is true now.** Every request shows its state, and loading, empty, failed, stale and done all look different. Motion runs only while its state is real, and progress is never invented. A failure stays where it happened until dismissed; it is never a toast, and closing it erases nothing. *Test: cut the connection mid-request; loading, failed, stale and empty each show, and none looks like success.*
6. **Help the decision.** When a screen exists to decide, it says what the numbers mean, how far to trust them and what to do next. Estimates look like estimates, data states its source and age, and a verdict has one tone and a word. *Test: nothing on a row argues with its verdict.*

**Unassuming**

7. **The baseline needs nothing.** Content, navigation, forms and preferences work before any enhancement loads and with no optional service. Enhancement adds speed and never moves or removes anything. What truly needs an enhancement says so in its own place, and the rest keeps working. *Test: with every enhancement off, the screen still works.*
8. **No language is the default.** All text comes from a catalog, formats follow the locale, layout mirrors by direction, and containers have room for 40% more text. *Test: it holds in a right-to-left locale and in a pseudo-locale.*
9. **Everyone reaches everything.** Keyboard access, one visible focus ring, a `size-target-min` hit area on coarse pointers, contrast minimums, reduced motion, and the same paths on small and large screens. Edges and words survive when the platform forces its own colors. *Test: no pointer, preference or screen size loses a function.*

### Self's own

**Exact**

10. **Quiet surfaces.** The Desk is flat; the Room's glass is the only material, and it never holds data; gradients SHOULD be rare. One accent serves interaction; green, amber and red mean state and nothing else; `color-brand` marks identity on about one percent of a screen and means nothing else. Small flair MAY appear when it says something; a glow is off by default. *Test: the screen reads as greys with ink, every other color is a state, a series or the brand, and the brand's share is a sliver.*
11. **Desk and Room.** Every region is the Desk or the Room. The Desk holds the work, opaque, and separates by surface step and hairline. The Room frames it: top bar, sidebar, footer, a menu or a popover, drawn as glass that blurs what passes beneath, with a hairline facing the Desk and no shadow. A layer takes the surface of what it holds. A container the same color as what it sits on has a dotted edge. *Test: point at any region and name its surface; data never sits on glass without its own opaque sheet, and every edge is visible at a glance.*
12. **Compact and exact.** Light rounding, light padding, few sizes, one weight. Hierarchy comes from tone, size, face and case, never weight: a muted mono label in capitals over a value, one serif title at the display step at most. Neighbors share a height, things on a line share a center, and text of different sizes shares a baseline. Things in a column share an edge: in a list of labelled values the labels take the width of the longest, so every value starts on one edge whatever its label's length, and numbers end on one. *Test: nothing under `size-type-meta`, neighbors at one height, a mixed row on one center, and a column of labelled values on one edge.*
13. **Data is set as data.** Numbers and quantities, ids, hashes, hosts, URLs, paths, versions, times, tickers, codes, commands and log lines are mono, tabular, left-to-right and isolated. Prose and names never are; a label in capitals is mono but neither tabular nor isolated. *Test: a value never reorders inside a right-to-left sentence.*

## 4. Foundations

### Color

Colors are set only by a theme. A theme defines every value below for light and dark, and changes nothing else. Theme and mode are separate choices; mode is light, dark or system. `neutral` is the default and only theme.

Every color comes from the palette generator, and none is picked by hand. [palettes.json](palettes.json) states Self's palettes, each made from a source color or derived from another, with the status palettes harmonized toward the primary and held in their hue bands, and gives each color token a palette and a tone for each mode. Every tone a token uses is a token of its own, `color-palette-<palette>-<tone>`, and each color below is an alias to one. To change a color, change `palettes.json` and generate the tokens again; the values below follow. The primary is the brand haze, so the neutrals carry a trace of its blue, a little more for muted text and strong edges, and the accent is its darkest and lightest ink. `color-brand` has a palette of its own, held apart from danger and warning by the palette generator's distinct check. `color-scrim` and the shadow color are black with transparency, outside the palettes.

| Token | Role | Light | Dark |
|---|---|---|---|
| `color-bg` | Ground: what the page rests on | `#f0f0f3` | `#060809` |
| `color-surface` | Sheet: where content is read | `#ffffff` | `#111416` |
| `color-surface-2` | Fill within a sheet: title bands, hover, tracks, neutral chips | `#e4e5e8` | `#222426` |
| `color-border` | Hairline that separates | `#d3d4d7` | `#242628` |
| `color-border-strong` | Control outlines, dotted edges | `#81878d` | `#60666c` |
| `color-text` | Main text | `#0f1113` | `#dfdfe2` |
| `color-text-muted` | Secondary text; nothing lighter exists | `#5b6267` | `#a0a7ad` |
| `color-accent` | Link, selection, progress, primary action, focus ring | `#06121a` | `#f0f7ff` |
| `color-accent-hover` | Accent under the pointer | `#2f3b44` | `#ffffff` |
| `color-accent-contrast` | Text and marks on accent | `#ffffff` | `#06121a` |
| `color-success` | Good | `#00694e` | `#70c3a3` |
| `color-warning` | Needs attention | `#755e00` | `#d4b656` |
| `color-danger` | Bad; destructive | `#b51f47` | `#ff738a` |
| `color-brand-haze` | "hazy" and "://" in the wordmark | `#5b6771` | `#cad6e1` |
| `color-brand` | The brand's warm hue: a mark of identity on about one percent of a screen (a declared stripe, the active item of a Room's navigation), never text or state | `#bf5a00` | `#da6d19` |
| `color-room` | The Room's tint: its opaque fill, and its glass at `opacity-room` (Desk and Room) | `#f0f0f3` | `#060809` |
| `color-series-1` to `color-series-6` | Chart identity, in this fixed order | `#2877d5 #c13985 #707e02 #6250d6 #c2570c #049090` | `#3e87e5 #e154a0 #8f9e2a #8e7fff #e06d26 #32a5a5` |
| `color-scrim` | Behind a modal layer | Black 45% | Black 45% |

- **Tones** are neutral, accent, success, warning and danger, with no others and no synonyms. A tone is a word, not a token: its color is the token `color-<tone>` (`color-accent`, `color-success`, `color-warning`, `color-danger`), and neutral has no color of its own (see Tint). The words shown belong to the app. A toned component with no tone is neutral.
- **Meanings.** Every meaning takes one of the five tones, or is a state, and always has its word; none has a color of its own.

  | Meaning | Tone or state | Form |
  |---|---|---|
  | No state, or waiting | neutral | Its word |
  | Information | accent | Its word, as any Notice or Chip in the tone |
  | In progress, or emphasis | accent | Motion only while the work runs (Motion) |
  | Good | success | Its word |
  | Needs attention | warning | Its word |
  | Bad, or destructive | danger | Its word |
  | Pending: asked for, not yet begun | neutral | Its word, with no motion; once the work runs it is in progress |
  | Unknown: the value cannot be known now | neutral | Its word, never a blank or a dash |
  | Unavailable: cannot be used here | neutral | Its word; where a whole function is missing, a Work area and its hatch |
  | Generated: made by a model, outside a conversation | neutral | A Chip with a word such as "Generated" beside what was made |
  | Selected | the Selected state | Its mark (States) |
  | Disabled | the Disabled state | `opacity-disabled` (States) |
- **Tint.** A tone's background is 12% of its color behind text in its color. Neutral is `color-surface-2` behind `color-text-muted`, and its rail is `color-border-strong`.
- **Links in running text and the link-variant button** are always underlined, offset 2, in every state, because an ink accent would otherwise blend with text. Navigation controls mark themselves by place and form.
- **Contrast.** On `color-bg` and `color-surface`: 4.5:1 for `color-text`, `color-text-muted`, `color-accent`, the state colors and `color-brand-haze`; 3:1 for `color-border-strong`, series and icons. Also 4.5:1 for `color-text-muted` and `color-brand-haze` on `color-surface-2`, a tone on its own tint, text and muted text on a 12% row, `color-accent-contrast` on `color-accent` and `color-accent-hover`, and `color-surface` on `color-danger`. Steps stay apart: at least 1.08:1 between surfaces, 1.1:1 for `color-border` on `color-bg`, 1.2:1 on `color-surface`.
- **Series** colors are identity, never state; a series takes a state tone only when it means good or bad, never both kinds in one chart. Neighbors stay distinguishable for color-blind readers.

### Type

Line height applies to paragraphs only; everywhere else a line is the glyph height and is centered by its capitals (Axioms).

| Step | Size / paragraph line height | Use |
|---|---|---|
| `size-type-meta` | 12 / 1.4 | Labels, table headers, chips, metadata. The minimum |
| `size-type-small` | 13 / 1.45 | Supporting text; mono data beside body text |
| `size-type-body` | 14 / 1.45 | Compact body |
| `size-type-prose` | 16 / 1.55 | Roomy body; fields on touch |
| `size-type-title` | 18 / 1.3 | Dialog titles, key values, the utility wordmark |
| `size-type-display` | 40 / 1.2 | A screen's one hero title, in `font-display` |

- **Tracking.** Letter spacing follows the size by one rule, so no step's spacing is picked by hand: `min(0, a + b·e^(c·size))` em for a size in px, rounded to thousandths, with `a`, `b` and `c` stated in [tokens.json](tokens.json) under `$extensions` → `hazylua.self` → `tracking`. Large type is set closer, and the curve reaches 0 at the reading sizes, which keep the face's own spacing. Each step's result is its `tracking-type-<step>`; `node tools/tracking.mjs --write` writes them, and the check fails where one differs from the rule. A label's tracking in capitals and the wordmark's are the component's own, outside the rule.
- **Families.** `font-sans`: IBM Plex Sans, then the platform's sans. `font-mono`: Lilex, IBM Plex Mono, then the platform's mono, with ligatures off. `font-display`: IBM Plex Serif, for the display step only. `font-brand`: Ubuntu, for the wordmark only. The families are served with the tool, never fetched from a third party, and a web font never replaces another after first paint: one that is not ready in time is skipped for that visit.
- **Weights.** 400 everywhere; 500 only in the wordmark. No seventh size.
- **Roles.** Screen and section titles: `size-type-body`, or `size-type-title` for a section that leads, with a real heading outline whose top heading is the screen title. A hero title: `size-type-display`, `font-display`, with its letters set closer by `tracking-type-display`, -0.025em, at most one on a screen. Label (stat label, table header, group label in a side list, a Room's navigation heading): `font-mono`, `size-type-meta`, muted, in capitals with 0.06em tracking. Key value: mono, `size-type-title`, in its tone when it carries state.
- **Case and style.** Capitals only for labels in `font-mono`, only in scripts that have case, and never for meaning. Decorative italics SHOULD NOT be used.

### Space and shape

- **Space** is one unit, `size-space`, of 4px, used at multiples 1, 2, 3, 4, 6 and 8. Multiples 0.5 and 1.5 are allowed only inside a component, never between components. Blocks sit `size-space-block`, 16px, apart, and sections `size-space-section`, 24px. The multiples are data, the space rule in [tokens.json](tokens.json) under `$extensions` → `hazylua.self` → `space`, which the check and every implementation read; the words here follow it.
- **Padding.** Nothing inside a container with a visible edge or fill touches or runs tangent to that edge: text, icons, glyphs, a select's chevron, a close button's mark. Each sits at least 6 from the block edges and 8 from the inline edges, so nothing feels pressed against its frame. A chip and a control of fixed height center their content on the block axis instead, and keep the 8 inline. Two marks side by side inside one frame, such as a value and a chevron, keep 8 between them too. A platform-drawn part that ignores the padding (a native select arrow) is replaced by the system's own mark.
- **Radius.** `size-radius-ctl` 2 for controls; `size-radius-card` for containers (2 compact, 4 roomy); `size-radius-bubble` 4 for speech. Full rounding only for chips, dots, rail bars, scrollbar thumbs and tiny round buttons, never for buttons, fields or cards.
- **Edges.** A solid hairline by default. Dotted for a container with no fill of its own. Controls are not containers: they keep a solid outline. Dashed appears only on a chart's projected line.
- **Dots.** A dotted edge is round dots, 1.5 across, 4 apart, in `color-border-strong`, never the platform's square dotted border, so it never reads as dashed. On a frame the dots follow the corner radius.
- **Quiet borders.** A secondary control's border sits close to its background and strengthens on hover or focus. A text control's outline is always clearly visible.

### Desk and Room

- **The Desk** is where the work is read and changed: sheets (`color-surface`) on the ground (`color-bg`), opaque, separated by surface step and hairline. A pattern's main region, a Dialog and a detail layer are Desk.
- **The Room** frames the Desk: a top bar, a sidebar, a footer, a Menu, a Popover. Its fill is `color-room`. Where the platform can blur what lies behind, it is drawn as glass: `color-room` at `opacity-room`, blurring what passes beneath by `size-room-blur` (8 on a layer the size of a control). Only the Desk scrolls under the glass, and only under a top bar.
- **Where a surface is declared.** `surface` is set on a pattern's region (a box or a slot) and on a floating layer's root, never on a component inside a region; everything inside takes the surface of what holds it. A layer takes the surface of what it holds: a Menu and a Popover hold choices and words, so they are Room; a Dialog and a detail layer hold work, so they are Desk.
- **Fallbacks.** The Room is opaque `color-room` wherever glass is not drawn: when the platform cannot blur, when the reader asks for less transparency or more contrast, and in print. Under forced colors it is the system's canvas with its hairline. `opacity-room` is never under the floor the check derives, at which text and muted text on the glass keep 4.5:1 over text passing beneath.
- **A band** (a header, a footer, a message field) is Room: it has a hairline facing the Desk and casts no shadow.
- **Shadows** have no blur. `shadow-pop`: 3px, under a floating layer. Black at 16% in light and 60% in dark; a layer opened from a dark band keeps the light value. Nothing else casts a shadow.
- **Layer order:** content, bands, floating layers, modal.

### Sizes

- **`size-control-h`, 28px:** the height of every button and control. A variant without a visible border keeps a transparent one.
- **`size-target-min`, 40px:** the minimum hit area on a coarse pointer. Buttons and links extend it invisibly; a text control grows to it, because its hit area is its box, and buttons in a row with it stretch to match. Icon buttons sit at least 12 apart on a coarse pointer, so their hit areas do not overlap.
- **`size-rail`, 3px:** the strip of one tone that marks state on an edge.
- **Icons:** 12 beside small data, 16 in controls, 20 for a primary glyph such as send.

### States

| State | Look |
|---|---|
| Hover | A quiet control's border strengthens or its fill steps to `color-surface-2`; on `color-surface-2`, where that fill would not show, its border strengthens to `color-border-strong` instead. `color-accent` steps to `color-accent-hover`; `color-danger` mixes 12% toward `color-text`; a link takes `color-accent-hover`. A disabled control does not react |
| Pressed | The hover look, shown at once, with no motion |
| Focus | One ring: 2px `color-accent`, offset 2px. A control made of parts rings the whole while its input has focus; a button inside rings alone when it has focus |
| Selected | Full-strength text plus one mark that fits the element: rail, underline, border, inner ring or raised fill |
| Disabled | `opacity-disabled`, 55%; a not-allowed pointer |
| Busy | The label says what is happening, the control cannot fire twice, and a wave runs on its border or value |
| Invalid | `color-danger` outline, with the message beside the control |
| Faded | `opacity-faded`, 70%, with a word saying why. Stale values (not their status line or failure Notice), and rows a person turned off to compare (except their switch) |

State is exposed to assistive technology, not only drawn.

### Motion and accents

- **Durations.** `duration-fast`, 120ms: response to touch and hover. `duration-enter`, 200ms, `ease-enter` (0.2, 0.7, 0.2, 1): an element entering, fading in. A StatusArea's message also changes by its named animation, in `duration-enter`. Nothing else moves, and nothing but a loop exceeds 200ms.
- **Pulse.** A halo expanding from 55% of a mark's color to nothing, while a live state is real; a Dot holds its spread and its times.
- **Wave.** A highlight crossing a value (`color-text-muted`, `color-text`, `color-text-muted`) or a border (`color-accent`), 2s, only while loading is real.
- **Spin.** A sending indicator turns while sending is real.
- **Decorations.** Declared choices that offset a technical look, never added by a screen: a Work grid's hatched gutters, in a shade of the ground; a Panel's 2px stripe of `color-brand` along its top edge, on the one panel a screen is about. Each is an axis in its component's file.
- **Glow.** A tight colored halo that a few key elements MAY turn on: a 1px ring at 50% plus a 2px blur spread 1px at 30%, so it hugs the edge and never fogs the surroundings. It names a tone (accent, success, warning, danger) or is absent, MAY breathe slowly (to a 1px ring at 70% and a 3px blur spread 2px at 40%, over 2.4s), and never replaces a border. No glow reaches further than 4px.
- **Hatch.** Thin diagonal lines in a shade of the color they cross, never a foreign color laid over it: lighter on light ground, darker on dark. A work area, an empty StatusArea and a meter fill each hold their shade and spacing; a meter's warning bar is striped in a paler amber in light mode and a deeper amber in dark.
- **Reduced motion.** Under the platform's preference, loops stop and everything else takes 1ms. Nothing depends on motion to be understood.

### Icons

Never a Unicode character as an icon: a drawn vector icon or none. Icons are Lucide's, drawn from [icons/catalog.json](icons/catalog.json) on its 24 grid; a glyph Lucide lacks is drawn in the same grid and caps, and the catalog marks it as Self's. They take the text color and a round stroke of `size-icon-stroke` at every size, finer than Lucide's default, so a 12 and a 20 read as one family. Sizes are 12 beside small data, 16 in controls and 20 for a primary glyph. They sit 8 from a label (6 at small size) and share a center with their text. Decorative unless they stand alone; then they have a name from the catalog. Directional icons mirror in right-to-left; objects, logos, media controls and vertical arrows do not.

### Identity

Every tool carries the wordmark `hazylua://` plus its name, as a protocol starts an address: `hazy` and `://` in `color-brand-haze`, `lua` in the theme's `color-accent`, then the tool's proper name, as data, in `color-text`.

- Set in `font-brand`, weight 500, tracking -3% (`://` -2%), on a transparent background.
- It is text, never an image. It is never translated, mirrored, set in mono or split across lines.
- It is the link home: at the inline-start of a workbench header at `size-type-title`, followed by a divider and the screen title; or at `size-type-meta` above a centered title in a reading frame. A single-screen tool MAY let it be the whole title.
- Deep purple `#6C26D8` is only the fallback for `lua` outside an app, with no theme to follow.

### Layout and density

- **Density.** Compact: `size-type-body` body, 2px cards. Roomy: `size-type-prose` body, 4px cards. The rail follows the corner. Everything else is shared.
- **One window breakpoint at 1024 and one container cut at 512,** both scaling with the reader's text size. Anything that appears in containers of varying width SHOULD use the container cut.
- **Small:** a single column, critical information first, secondary behind disclosure, nothing silently removed. **Large:** use the space to compare, not to scale up a phone layout.
- **Horizontal scroll** never reaches the page; a table or tab row scrolls inside itself.
- **Scrollbar.** Every scrolling region uses the same one, the page included, and nothing styles its own. No arrows and no visible track: a thin, quiet thumb, fully rounded, 4 wide and centered in an 8 gutter, in `color-border-strong` mixed halfway into the ground it scrolls over, so it is there without drawing the eye. It takes full `color-border-strong` under the pointer, and `color-text-muted` while dragged. Where a platform allows only colors, it keeps its own thin bar in those colors. Touch platforms keep their overlay scrollbars, and forced colors keep the platform's.

### Language and direction

- **No text in code, assets or images,** including accessible names, placeholders, titles and alternative text. A catalog holds the text per language, addressed by identifier. A message has named placeholders; a translator can move marks for emphasis and data inside it.
- **Never build a sentence from fragments.** Plurals, gender and ordinals use the catalog's rules: CLDR categories, never an assumed two forms.
- **Format** dates, times, numbers, currency, units, lists and relative time with the platform's locale facilities, in the user's locale. A technical timestamp keeps one 24-hour shape in every locale.
- **The user picks the locale,** defaulting to the platform's. Declare language and direction. A change applies without losing entered data.
- **Layout is start and end, never left and right.** Mirror directional layout and progress. Isolate user content and mixed-direction text, which picks its own direction.
- **Leave room:** no fixed width on anything holding text, nothing essential truncated without a way to read it, line heights and fallbacks that cover other scripts.
- **Data is not translated.** Names, ids and enum values show as they are. Idioms and untranslatable abbreviations SHOULD NOT be used.
- **Test set:** the source language, one right-to-left locale, a pseudo-locale with 40% longer text, a phone and a large screen, light and dark, no enhancements, forced colors.

## 5. Structure

- **Tokens hold roles, components read tokens, themes set values.** A token has one name.
- **Density and mode are scopes;** a region can change them and everything inside follows. So can a dark band: a header that stays dark in light mode, offered as a theme option.
- **One component, one element.** Larger pieces are composed from parts: a field holds a label and a control rather than taking them as settings. Parts declare their role, parents space their children, and the caller only places.
- **A variant is a set of values, not a new structure.** Variant and size are separate axes. A new look is a variant, never a local override.
- **State is declared on the element,** so the first render can show it and no running program is needed.
- **Going somewhere is a link; acting is a button.** All navigation passes through one seam.

### Composition

An interface is a tree, and every node in it is a component or a pattern with its choices, state, inputs and words. Nothing else goes in: no value, no style, no part a component does not have. The tree and the system's version are the whole specification of a screen, so it can be rebuilt from them on any platform.

- **A component's parts are fixed.** The caller fills only its slots. A slot says what it accepts, by component and pattern name or as plain text, and how many; anything it does not list is an unsupported combination, and the check names it. A slot the component does not mark optional is filled in every use.
- **A pattern is the same one level up.** Its regions are slots in a layout. It lays its parts out on the surfaces, `color-bg`, `color-surface` and `color-surface-2`, with spacing from the scale; every other color, and every type step, comes from the components it holds. Like a component, it lists the grounds it may lie on. A **frame** holds a whole screen, a **composition** arranges components for one task and is placed in a slot, and a **behavior** says how any region acts over time or across sizes.
- **Relations are declared.** How one part acts on another is one of seven verbs: it opens, closes, controls, labels, describes or updates it, or returns focus to it. Each says what sets it off: a press, Escape, a press outside, a change, a submit, back, or the other part closing.
- **Adaptation is by condition,** the same conditions a component has: a window under the window cut, a container under the container cut, a coarse pointer, reduced motion, forced colors.

- **Everything lies on a ground it lists.** The ground under an item is the nearest opaque fill above it, whether a pattern's, a component's or the page's, which is `color-bg`. A component or pattern on a ground its file does not list is an unsupported combination.

The shapes are in [schemas/](schemas): a component in `components.schema.json`, a pattern in `patterns.schema.json`, an interface in `interface.schema.json`, a resolved interface in `resolved.schema.json`. [examples/](examples) holds interfaces written with them, each beside its resolved specification.

### Resolution

An interface becomes values in stages, and only the first takes judgment:

1. **Requirements and composition.** A person or an agent writes the interface: which patterns and components, their choices, state, inputs and words. It is the one place where AI can help, and it can only name what the system has. What it cannot do with what the system has, it records in the interface instead of improvising: each recommendation it departs from, with its reason, and each requirement the system cannot meet with what is missing.
2. **Structure.** Each item takes its axes' defaults, the caller's choices and what its derive rules set, shows the optional parts it asks for, and finds the ground it lies on.
3. **Theme.** Every token resolves in the interface's context, its mode and density, through the token resolver.
4. **Looks.** Each component and pattern resolves its look in the order its schema states.
5. **Validation.** Every item is accepted where it is placed and lies on a ground it lists, every reference resolves, and every text, icon and line meets its contrast minimum on what lies under it, in every mode and density.
6. **Output.** The resolved specification: the same tree, with every property's value and where it came from, the look, the token and the aliases it went through. It is the source of truth for a screen; a platform draws it and adds nothing.

The same interface, version and context always give the same specification, and a reference that does not resolve is an error, never a guess.

## 6. Components

Every component is defined in [components/](components), in a file named for it in lowercase with words joined by hyphens (Description list is `components/description-list.json`), in the shape [schemas/components.schema.json](schemas/components.schema.json) gives: its parts, every measurement and color in each choice, state and ground, its role and its keys. Pieces only one kind of tool needs live in an extension, [extensions/](extensions)`<name>/components/`, under the same rules and names unique across both. Its entry here says what it is for, when to use it, and what it does that is not yet data; it states no value its file holds. The check resolves every look in the files and measures their colors.

### Marks

- **Wordmark.** The tool's identity and its link home, as Identity describes: at the title size at the start of a workbench header, at the meta size above the centered title of a reading frame.
- **Dot.** A state at a glance, in a tone, always with a word or an accessible name. It pulses only while a live state is real, faster while connecting and faster still while reconnecting. A neutral dot is drawn in the color of a strong edge, because neutral has no color of its own.
- **Spark.** A trend with no axis, always beside the number it trends. Scaled to its own range, so never compared by height. Missing values break the line. Newest at the inline-end; it mirrors. Beside a Delta it is a trend, with one tone for both, set by which way is good: up, down or neither. It sits on the ground or a sheet, never on a fill within a sheet, where its wash would not show.

### Actions

**Button.** It acts on something, or, given a destination, goes there with the same look. It is sized to its label, which never wraps and is never cut; a narrow place uses a shorter message.

| Variant | Use |
|---|---|
| Primary | The main action of a region; one per region |
| Secondary (default) | Every other action |
| Danger | Destroys something, after confirmation |
| Ghost | A quiet action in a band |
| Link | A light action |
| Icon | Close, reveal or open: one glyph, its name from the catalog |

Medium is the default size; small is for a row action. An icon sits at the inline-start, before the label. Selected is marked by a border, or, on primary and danger, whose fill would hide a border, by an inner ring in the button's text color. Busy waves the border, or the label of a link, which has no border to wave. A copy action reports in its own label, which keeps the width of its longest form: "Copied" for 2 seconds, or "Copy failed" until the next try. Where copying cannot work it does not show, and its place stays.

### Fields

- **Field.** One value: its label above the control, an optional description, and its error. A placeholder never replaces a label. An error sits beside its control and clears when corrected, with no close button. A field that can fail keeps one empty line for it, so it appears without moving anything. A field with a limit shows its count against it, "188 / 250", under the control at the end; past the limit it says by how much, in words, in the danger tone.
- **Fieldset.** A group of fields under a legend, with an optional description.
- **Text control** (single line, multi-line, select). A typed or chosen value. Mono for paths, keys and numbers. Sensitive values have a reveal button. A select draws its own chevron, which its value truncates before; under forced colors it falls back to the platform's arrow, and on touch it keeps the platform's list. On touch the control grows to the hit area and the roomy type step.
- **Slider.** A value on a range, with the exact value beside it in mono and an optional tick at the recommended value. The thumb's ring shows whatever lies beneath, the track cut away behind it; without script, where the thumb's position is unknown, the ring is opaque. Larger on a coarse pointer.
- **Switch.** On or off, taking effect at once. State is position and fill. It always has a name.
- **Checkbox.** On, off, or mixed for a group partly chosen, applied when the form is sent. Its label is part of the target.
- **Radio group.** One choice among a few, all shown, under a legend; arrow keys move the choice. Past about six options, a select reads better.
- **Upload.** The platform's file chooser filling a dotted box. Once loaded it shows the file's name and size in mono. Dropping a file works at the baseline.
- **Segmented.** Self's toggle: an exclusive choice among two or more, changing at once with no animation. Its options keep their own order, and the chosen one is raised in its place, so choosing never moves an option. Two options are the common toggle; past five, or where names are long, a select reads better. Its options are either form choices or links, each with its own address. It hugs its options, or fills its place with the options sharing the width. Language names are written in their own language.

### Status

- **Chip.** A short label in a tone that never wraps. Mono for technical labels. On a tinted row or a `color-surface-2` band it sits on `color-surface`, its tint over that, so it never melts into the fill around it.
- **Delta.** A change: sign and value, no icon. Direction is carried by the sign and a hidden word; tone says good or bad, defaulting to up is good. Flat is neutral and has no sign.
- **Notice.** A message in a tone. Its rail follows the corner: an inline-start border on a small corner, and on a large one a rounded inset bar, because a side border on a large radius becomes a crescent. Announced politely. In conversation it starts with a keyword and ends with a fact.
  - **As a failure:** the danger tone, announced at once. An optional title, a message in clear language, technical detail on its own mono line, always a close button at the block-start and inline-end, and "Try again" when there is a path. On a screen it sits on a Veil over the affected region, or in a place reserved for it. In a stream it is the next item under the affected message. A new failure makes a new message.
- **StatusArea.** A small notice board with its own address, usually empty, holding at most one message. A message stays until another replaces it or it is wiped, by whoever sent it or by the reader's close button. There is no queue, no history and no timer, so a later message erases an earlier one: what the reader must not miss is a Notice, and a failure stays where it happened.
  - **Empty:** a place visibly reserved for something, hatched, with no text, framed as a work area is. It looks the same whether or not a message has ever been there.
  - **Message:** one piece, opaque over the hatch, the full size of the place, starting with a keyword in its tone, then the time it arrived and a close button. Space for the button is kept whether or not it shows.
  - **Size:** the place never changes size. A longer message scrolls inside itself and can take focus; it is never cut and never grows the place.
  - **Arrival:** `wipe` by default: the whole message, button included, sweeps over the old one or over the hatch from the reading start, and mirrors by direction. Wiping it away sweeps the same way and reveals the hatch. An area or a message can choose `roll` (the old message leaves upward as the new one comes in from below), `fade` (the entrance above), `words` (words appear in reading order) or `cut` (at once). Nothing inside a message moves or changes while it does. Words stay whole, so joined scripts keep their shapes. A new message interrupts one still arriving. Under reduced motion every arrival is a cut.
  - **Place:** a footer or a title band. In a header on a small screen it takes a row of its own.
  - **Baseline:** the first message is in the first render, and the close button is a form or is absent. A message is announced politely, once. Closing moves focus to the area.

### Data

Estimates and data health, wherever they appear: an estimate carries a tilde, is read aloud as "about", and has words around it saying it is directional; it never shows more digits than it has, and it is never rounded to look measured or presented as a total. Data health is a Stat of its own: what share of inputs meets the bar, or how much rests on one input, with one line in counts and the reason in a Popover. Past its limit it takes a tone.

- **Stat.** One figure in a tile: label, value, optional mono unit, optional Delta, optional content below. Two columns when small, four when large. **Empty:** it keeps its place, with the word "None" in the sans face at 400, muted, never a dash, plus the next step as a link where there is one. On a panel, tiles sit in a `color-bg` well with 12 padding.
- **Meter.** A load against a whole, in a tone: warning and danger past set loads, and under them accent, or success where low means healthy. Optional caption row, ticks and glow. In a table cell: a bare bar with the number beside it. Assistive technology reads the number.
- **Table.** Rows of values under their headers. Each row can take a tone of its own, as a verdict does, shown as its tint. Text at the start. Numbers and their headers at the end, numbers mono and never wrapping. Cell values are isolated so columns stay under their headers in right-to-left. Every row lays its cells in the table's columns, so a column's header, values and total line up. It keeps its main column readable; truncate only secondary text. Inside a Panel, the panel frames it. The caption, a padded row above the header, says what the table shows and, when sorted, its order in words; an arrow on the sorted column's header points the way it runs, and an unsorted column keeps the arrow's room. The total row's numbers are in the text color under a stronger line, its word muted.
  - **Sort:** the header is a link, the state is exposed, an arrow shows it, and the caption says the order in words. Text sorts by locale.
  - **Live:** a table whose values change while it is on screen fixes its column widths, so a value never moves a column. A feed that rolls keeps a set number of rows from the start, and values change in place.
  - **Groups:** a row across the table, unfilled, with the name and, beside it, a count chip and a rollup chip, so the table can be read closed. Rendered open; collapses at the baseline; sorted within each group.
- **Chart.** For change over time; one number is a Stat, and a few values are a table with Meters. One value axis, never two. The axis keeps zero, except a line about change; an area always does. Ticks are clean steps. A chart never gets its own scrollbar.
  - **Marks:** a wash only under a single series. A dashed line is a projection, and it starts from the last measured value. A gap in data breaks the line.
  - **Color:** a series number stays with its entity whatever the filter. Past six, fold into "Other" or split into small charts. Forms where any two marks can touch carry three.
  - **Text:** text tokens only; a short line or dot beside it carries identity. Axis and dates are mono. Label ends and extremes, never every point; if end labels would overlap, drop them all.
  - **Parts:** a legend above the plot for two or more series, where a dashed series has a dashed key. A caption saying what a point means and when it was taken. A table twin one click away, also at the baseline.
  - **Tooltip:** only as an enhancement, and only a copy of what the table holds: a 1px crosshair snapping to the nearest position, one tooltip listing every series, value strong and name muted. The same from the keyboard, with arrow keys moving visually in either direction.
  - **Direction:** marks mirror; text never does.
- **Description list.** Labels and their values, one pair to a row, as a details pane, an order summary or a file's metadata shows them: the label muted, the value beside it, every value starting on one edge. No leaders and no total; a total is a Table's total row.
- **Timeline.** Events in time order down a hairline, each a Dot on the line with its time in mono, its name and an optional sentence. An event's tone is carried by its dot and the dot's word only; its text stays neutral. Oldest first unless the screen says otherwise. New events arrive at the end of the list, which grows without moving the events above.
- **Output.** Generated text to take away, selected whole with one click. It does not wrap, because a line broken at a hyphen misreads; it scrolls inside itself and can take focus.

### Containers

Dialog, Popover, Drawer and Menu are floating layers: each lies over the page in its own layer and opens at the baseline where the platform allows; otherwise it is its own page. Escape closes each, and focus returns to what opened it. A press outside closes a Popover, a Drawer or a Menu, never a Dialog, which waits for its decision.

- **Panel.** A titled region of a tool. Its title truncates to one line; title, state chip and actions share the title band, which wraps before anything overlaps. Its body has no padding when it holds a table. Optional: a rail and chip for state, a wave on its border while loading, a glow, a close button where it can be dismissed. A card arriving in a stream enters at `duration-enter`. At a layer's edge, as a Drawer's content, it has no frame of its own and its title band stays in view while it scrolls.
- **Dialog.** Blocks for a decision, over `color-scrim`. Actions at the inline-end, the secondary before the primary. A long body scrolls; title and actions stay. It keeps a margin from the page's edges on a small screen.
- **Popover.** A short explanation, opened by a small round button beside what it explains. It opens against its button, or centered where there is no room. It works on touch, where hover does not. Its button's hit area reaches 4 past its circle on a fine pointer, because it sits within text, and is the full hit area on a coarse one.
- **Drawer.** Read beside the page, at its inline-end edge, over `color-scrim`; the full width where the page is narrower. It holds a Panel at the edge, with a close button in its title band. Its only edge is the hairline facing the page. Release notes are a drawer opened from a version chip beside the wordmark: each release a mono version and date and one line of what changed.
- **Veil.** Covers a region whose content is about to change or cannot be trusted, so the change happens out of sight and nothing around it moves. A layer exactly the region's size, with no blur, appearing at once. What is under it stays faintly visible and cannot be reached. It carries a word for what is happening, waving, on a label, or a Notice, opaque and lifted. Either sits at the block-start of the region and stays in view while it scrolls. Only the affected region is covered. It goes when the change is done, and the new content is simply there.
- **Work grid.** Panels or things set side by side to compare, as tiles on an explicit grid, so they do not stack frame inside frame. Every cell holds a tile, an empty one included, so every cell is drawn, and the grid has no padding inside. Its lines are soft, halfway between a hairline and the sheet, because they divide one surface rather than frame separate ones; its outer edge is the same line. Its columns are a fixed count, or as many as fit for tiles of one kind. Past a narrow place it grows to its content and the place scrolls, as a table does.
- **Work grid tile.** One cell of a Work grid, filling it to the lines: a card's fill with no frame of its own, and the padding a filled container keeps. It holds what would otherwise be a card of its own. A tile lies on the ground where what it holds must be seen where it usually lies, and in a band's fill where it names a row or a column.
- **Work area.** Where a function needs an enhancement: a hatched frame and, centered, a localized message saying so. It is information, not an error: no close button, never a toast. When the function runs, hatch and padding go and its result fills the area. Inside a Panel, the panel frames it.

### Menus

- **Menu.** A list of choices that floats from the component it is attached to, its trigger: a button, or a Menu item for a submenu. It opens 4 below its button, its inline-start edge on the button's, and above it where there is no room below. Arrow keys move through its items, Home and End reach the ends, and typing a letter moves to the next item starting with it. Choosing an item that acts or goes somewhere closes the whole menu. It holds choices only: a short explanation is a Popover, and a form is a Dialog or a Drawer. Its items are links and buttons the baseline can reach in order, so it works before any enhancement loads.
  - **Submenu:** a Menu placed among another menu's items, its trigger a Menu item that leads to it. It opens beside its menu at the inline-end, its first item level with its trigger, and mirrors. ArrowRight, Enter or a press opens it with focus on its first item; ArrowLeft or Escape closes it and returns focus to its trigger. One submenu is open at a time. Under the container cut or on a coarse pointer, where a menu beside a menu does not fit or hover cannot reach it, it drills in instead.
  - **Drill-in:** the chosen item's choices replace the menu's items in place. The layer keeps its place and its inline-start edge, and does not animate. A header above the items is the one way back: a back glyph and the name of the item drilled into, a single crumb and never a trail of every level. Back, ArrowLeft and the header return one level, with focus on the item drilled into; Escape closes the whole menu.
- **Menu item.** One choice in a Menu, full width at the control height: an optional icon, its name, an optional current value muted at the inline-end, and a chevron where it leads to a submenu or drills in. Hover, focus and an open submenu step its fill to `color-surface-2`; nothing changes its size. A destructive item is in the danger tone and asks for confirmation.

### Navigation

- **Tab.** One view of a tool, as a link with its own address. Current and hover are marked by its underline, and current also by weight and full text. It never wraps.
- **Tabs.** The views of a tool, in the header's second row, one current. The row scrolls inside itself rather than wrapping, with room for a focused tab's ring.
- **Nav item.** One item in a side list, full width: a name, a line of metadata, a rail at the start. Hover and selection change its fill and rail, never its size.

### Extensions

- **Chat** ([extensions/chat/](extensions/chat)). Conversation, Message, Message meta and Composer, and the Reading frame pattern, for tools built around a conversation.
  - **Conversation.** The column of a conversation: messages and a meta line where something about the conversation changes. New messages are announced politely.
  - **Message.** *User:* a bubble at the inline-end. *Assistant:* no bubble, filling the column; emphasis never takes a heavier weight. Each takes its direction from its content. Hierarchy comes from alignment and background, not avatars or colors. Pieces attached to a message sit a set gap apart.
  - **Message meta.** A line about the conversation rather than in it, centered between two hairlines; technical values in it are mono.
  - **Composer.** Where a message is written and sent: a band with one field and a one-sentence footnote. The field is one bordered box: the message on top, growing to eight lines and then scrolling, and under it a toolbar row with optional tools, such as attach, at the inline-start and the send button, a square, at the inline-end, so send sits by the end of the message however long it grows. Empty or sending, send drops to a quiet fill with a muted icon rather than fading, under the pointer too. It sends at the baseline and is never disabled in the first render. While sending: an indicator, a changed name, no duplicates, and the text stays until sending succeeds.

## 7. Patterns

Every pattern is defined in [patterns/](patterns), in a file named for it (Workbench frame is `patterns/workbench-frame.json`), in the shape [schemas/patterns.schema.json](schemas/patterns.schema.json) gives: its parts and regions, what each region accepts, its layout and how it adapts, its states, its relations and the rules it applies. Its entry here says what it is for and what it does that is not yet data; it states no value its file holds.

### Frames

- **Workbench frame.** A tool people work in: the wordmark, an optional version chip, a divider and the screen's title in the header, actions at its end and the views below; content that scrolls alone; a footer for status, muted. An optional sidebar at the start becomes a Drawer under the window cut.
- **Reading frame** (chat extension). A tool people read in: one gutter throughout, a header with the menu button, which opens a Menu, a centered title under the wordmark, a context chip and a new-item button. On a large screen the frame is centered and an aside repeats the facts the stream tells on a phone. The reading column keeps its measure. Preferences stay reachable on a phone through the menu.

### Compositions

- **Form.** Several values asked for at once: fields in reading order, grouped under legends where they belong together, then the actions. A failure of the whole sits above the actions, and nothing entered is lost.
- **Confirmation.** A Dialog before what cannot be undone, naming the thing and the outcome. The safe way out comes first; the action is in the danger variant when it destroys something.
- **Preferences.** Theme, mode and language are ordinary form choices, stored where the first render can read them, so they apply with no flash. Enhanced, they apply at once. The theme choice appears only with two or more palettes. A pseudo-locale is never offered to users.
- **Inner navigation.** A detail layer covers the content while the main view stays live beneath it. It wipes from the inline-start edge and reverses to leave. Back, history and Esc close it, and focus returns to what opened it.
- **Verdict table.** Each row carries one verdict, computed once. The row's tone, its tint, a Dot, a Chip with the word and a Delta for the distance from the threshold all take that tone. Everything else on the row stays neutral, including any trend. A row with no verdict to act on has no tint. On a narrow table the word moves beside the name.
- **Threshold.** A Slider in a Field. Beside it: the exact value; a "Recommended" chip, or a button naming and returning to the recommended value; the outcome as a chip. Results update as it moves when enhanced, and on an explicit apply otherwise.
- **Ranges and filters.** One row above everything they scope, using Segmented with links. Durations come from the locale's formatter, in mono.

### Behaviors

- **Request states.** Model initial, loading, success, empty and failed. Feedback sits beside the action or region. Background updates are discreet and keep content usable. Only the waiting region is blocked. A region that will change size when its data arrives holds that size while loading, or changes under a Veil. Empty says what is missing and what to do, and looks different from a failure. A failure keeps what the user entered. In conversation: "Replying…" in place of the next message, with Stop when cancellable; history loads as `color-surface-2` blocks shaped like messages, without a shimmer; an empty conversation has one guiding sentence and at most three suggestions.
- **Live data.** A dot and a word for the connection, centered on one line; the word waves while connecting. On loss: last values stay faded, the word changes, and a failure Notice on a Veil gives the endpoint in mono with retry and close. Never blank the screen. A mismatched data version goes in a StatusArea, and is not a failure. Pausing a view does not pause the feed.
- **Polled data.** A status line names the source in mono and its age, which keeps counting. On a failed refresh, the line says so in `color-warning`, content fades, and a failure Notice on a Veil offers a retry. A retry shows the Veil with a word until it ends. Closing the Notice does not clear the stale state; only a good refresh does.
- **Narrow screens.** Secondary columns hide first, under the container cut of the table's own width. Shorter labels are separate catalog messages, never cut words. A name drops a prefix its group row already shows.
