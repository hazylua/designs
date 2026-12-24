# Design specification

The visual and behavioral identity of hazylua's tools. The specification is this file together with its data: the tokens, the component files in [components/](components) and the rules in [rules.json](rules.json). This file says what each thing is for and why; the data holds every value. It names no technology and holds on any platform; an implementation translates it and changes nothing in it.

**Levels.** MUST, SHOULD and MAY mean what [BCP 14](https://www.rfc-editor.org/info/bcp14) says, and only in capitals. A plain statement here is a MUST; a recommendation says SHOULD, and a free choice says MAY. A conforming implementation never breaks a MUST and breaks a SHOULD only with a recorded reason. Each axiom and principle is either **universal**, holding for any interface built this way, or **Self's own**, this system's style; [rules.json](rules.json) gives every rule's level, scope and how it is verified: by a named check, or by a person running its *Test*.

Names in `code` are design tokens, whose values are in [tokens.json](tokens.json) and the files [tokens.resolver.json](tokens.resolver.json) combines with it ([README](README.md)). A token's name starts with the kind of value it holds, `color-`, `size-`, `line-height-`, `tracking-`, `opacity-`, `duration-`, `ease-`, `font-` or `shadow-`, and the rest names its role; a type size `size-type-<step>` has its paragraph line height in `line-height-type-<step>`, and its letter spacing, in em, in `tracking-type-<step>`. A new token is named the same way. Sizes are device-independent pixels.

## Summary

This system makes sleek, dense working tools that look like precise instruments and tell the truth. Two surfaces give it its shape: the Desk, opaque, where the work is read and changed, and the Room around it, the sidebar and menus, drawn as frosted glass. Every screen has one lead, and everything else steps back. Warm stone neutrals like paper, hairlines, small rounding, three weights, labels in sentence case, figures in the sans with tabular digits, a serif for page titles and five tones give it its look, with ink as the mark of action and one ember brand hue marking where the reader is. It is one style at two densities, compact for tools and roomy for conversation. Two axioms outrank everything else: nothing shifts that the reader did not move, and text outside paragraphs is centered by its capitals, with no line height of its own.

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

1. **One lead, then quiet.** Every screen has one lead, the region or figure it is about, set apart by size, weight and position, and everything else steps back. Distinction comes from hierarchy, alignment, spacing, type, contrast and the steps between surfaces. Every mark stands for data or an action, except a decoration the system declares: a component's or pattern's own choice that offsets a technical look, named in its file, never added by a screen. *Test: blur the screen until no word can be read; one region still stands out. Every decoration on a screen is a declared choice; remove an undeclared one and nothing is lost.*
2. **One meaning, one form.** A closed vocabulary: five tones carry every meaning (Color, Meanings), with one focus ring and one rule for selection. A tone means the same in every theme, mode and component, and harmonizing a color never changes what it means. Equivalent things look equivalent, and color is never alone. *Test: cover the color; the state is still readable.*
3. **One identity in every context.** A component keeps its role, keys, states and meaning in every container, on every ground and at every density. Its look adapts to where it sits only as its file declares. *Test: put a component on each of its grounds and at both densities; its name, role, keys and states do not change.*
4. **Declared, never improvised.** Components compose only through their documented parts, axes, states, grounds and conditions; any other look is a new definition, never an override. The same definitions, version and inputs resolve to the same values everywhere, and every measurable rule has a check wherever one can be automated. *Test: every look on a screen can be traced to a choice its component's file declares.*

**Honest**

5. **Say what is true now.** Every request shows its state, and loading, empty, failed, stale and done all look different. Motion runs only while its state is real, and progress is never invented. A failure stays where it happened until dismissed; it is never a toast, and closing it erases nothing. *Test: cut the connection mid-request; loading, failed, stale and empty each show, and none looks like success.*
6. **Help the decision.** When a screen exists to decide, it says what the numbers mean, how far to trust them and what to do next. Estimates look like estimates, data states its source and age, and a verdict has one tone and a word. *Test: nothing on a row argues with its verdict.*

**Unassuming**

7. **The baseline needs nothing.** Content, navigation, forms and preferences work before any enhancement loads and with no optional service. Enhancement adds speed and never moves or removes anything. What truly needs an enhancement says so in its own place, and the rest keeps working. *Test: with every enhancement off, the screen still works.*
8. **No language is the default.** All text comes from a catalog, formats follow the locale, layout mirrors by direction, and containers have room for 40% more text. *Test: it holds in a right-to-left locale and in a pseudo-locale.*
9. **Everyone reaches everything.** Keyboard access, and where a surface shows its keys, every key it answers to, paging included, each beside what it does; one visible focus ring, a `size-target-min` hit area on coarse pointers, contrast minimums, reduced motion, and the same paths on small and large screens. Edges and words survive when the platform forces its own colors. *Test: no pointer, preference or screen size loses a function.*

### Self's own

**Exact**

10. **Quiet ground, clear signals.** The Desk is flat; the Room's glass is the only material, and it never holds data; gradients SHOULD be rare. Every pixel that is not grey or ink says something: an action or information in ink, a state in green, amber or red, each in a hue of its own, a series, or the brand. `color-brand` marks where the reader is, on the current item of the navigation, the current tab, the screen's lead panel, the mark of the Prompt they type in and the wordmark, which says whose tool they are in, and means nothing else. Small flair MAY appear when it says something; a glow is off by default. *Test: the screen reads as greys with ink; every other color is an action, information, a state, a series or the brand, and the brand marks only where the reader is.*
11. **Desk and Room.** Every region is the Desk or the Room. The Desk holds the work, opaque, and separates by surface step and hairline. The Room frames it: top bar, sidebar, footer, a menu or a popover, drawn as glass that blurs what passes beneath, with a hairline facing the Desk and no shadow. A layer takes the surface of what it holds. A container the same color as what it sits on has a dotted edge. *Test: point at any region and name its surface; data never sits on glass without its own opaque sheet, and every edge is visible at a glance.*
12. **Compact and exact.** Small rounding, few sizes, three weights. Rounding never nests: a frame that fills a rounded frame or reaches its edge is square, so every corner on a screen belongs to one frame. A title is larger or heavier than what it heads. Weight follows the role and never the state: 400 to read, 500 to press or scan (a button, a tab, a field's label, a column head, a figure), 600 for a title at `size-type-title` or under, where size alone cannot lead; so choosing never changes a width. A label that names a value is in sentence case in the sans; capitals are only for wayfinding, a navigation group or an eyebrow, in mono at `size-type-overline`. Neighbors share a height, things on a line share a center, and text of different sizes shares a baseline. Things in a column share an edge: in a list of labelled values the labels take the width of the longest, so every value starts on one edge whatever its label's length, and numbers end on one. *Test: nothing under `size-type-meta` but wayfinding in capitals; no rounded corner sits inside or against another; no state changes a weight; neighbors at one height, a mixed row on one center, and a column of labelled values on one edge.*
13. **Data is set as data.** Money, quantities, counts, dates and times are set in the sans with tabular digits, so a column of them lines up and a figure reads as a word. Ids, hashes, hosts, URLs, paths, versions, tickers, codes, commands, log lines and text copied as it came from another system, such as a bank's description, are mono. Every value is left-to-right and isolated; prose and names are neither. *Test: a value never reorders inside a right-to-left sentence, and a column of amounts ends on one edge.*
14. **Space says what belongs together.** Parts of one thing sit at most 8 apart, and separate things at least 16. A frame's padding is at least the largest gap inside it, and two frames sit at least their padding apart. A heading has at least twice the space above it as below. One frame per region: nothing framed sits inside another frame except a control, a table or a Work grid, so groups inside a frame are told apart by space and hairlines, never by another box. Where hairlines part a frame's items, one also parts the first item from the frame's head, so every item is set off the same way: the same hairline, never a heavier or darker line, so the head reads as the first row of the list rather than a lid on it. A stronger line marks only an end, such as a total under its rows. *Test: in every frame, padding ≥ every gap inside it; no well or tile sits in a panel; every heading sits closer to what it heads than to what comes before; the line under a head is the hairline between its items, 1 wide in `color-border`.*

## 4. Foundations

### Color

Colors are set only by a theme. A theme defines every value below for light and dark, and changes nothing else. Theme and mode are separate choices; mode is light, dark or system. `neutral` is the default and only theme.

Every color comes from the palette generator, and none is picked by hand. [palettes.json](palettes.json) states Self's palettes, each made from a source color or derived from another, and gives each color token a palette and a tone for each mode. Every tone a token uses is a token of its own, `color-palette-<palette>-<tone>`, and each color below is an alias to one. To change a color, change `palettes.json` and generate the tokens again; the values below follow. The palette is Ember and ink. The primary is a warm stone, and the neutrals carry a trace of it, so the ground reads as paper rather than a blue-gray, a little more for muted text and strong edges. The accent is ink, a palette of its own: near-black in light mode and near-white in dark, so an action is a firm mark rather than a color, and color is left to the brand, the states and the charts. Links are always underlined, so ink links never depend on color. The brand is ember. Success, warning and danger each keep a hue band of their own, unharmonized, so the three never drift toward one another. `color-brand` has a palette of its own, held apart from danger and warning by the palette generator's distinct check. `color-scrim` and the shadow color are black with transparency, outside the palettes.

| Token | Role | Light | Dark |
|---|---|---|---|
| `color-bg` | Ground: what the page rests on | `#f5f0e9` | `#0c0b08` |
| `color-surface` | Sheet: where content is read | `#ffffff` | `#191714` |
| `color-surface-2` | Fill within a sheet: title bands, hover, tracks, neutral chips | `#f0eae3` | `#23211d` |
| `color-border` | Hairline that separates | `#e1dcd5` | `#32302c` |
| `color-border-strong` | Control outlines, dotted edges | `#8b867a` | `#797469` |
| `color-text` | Main text | `#211f1b` | `#f0eae3` |
| `color-text-muted` | Secondary text; nothing lighter exists | `#625e53` | `#b1ab9e` |
| `color-accent` | Link, selection, progress, information, focus ring | `#221f1b` | `#f2eae3` |
| `color-accent-hover` | Accent under the pointer | `#0d0b07` | `#ffffff` |
| `color-accent-fill` | A filled action: the primary button, a checked box or switch, a chosen day. Equal to the accent: ink, with the sheet's color on it | `#221f1b` | `#f2eae3` |
| `color-accent-fill-hover` | The filled action under the pointer | `#33302b` | `#d8d0ca` |
| `color-accent-contrast` | Text and marks on the filled action | `#ffffff` | `#1a1713` |
| `color-success` | Good | `#2c6a3d` | `#99dba4` |
| `color-warning` | Needs attention | `#805600` | `#ffc876` |
| `color-danger` | Bad; destructive | `#ad1f38` | `#ff9197` |
| `color-brand-haze` | "hazy" in the wordmark, and the words of a hyphenated tool name before the last | `#6a655a` | `#a8a396` |
| `color-brand-scheme-end` | The second slash of "://" in the wordmark, an echo of the first | `#ff9563` | `#a23f00` |
| `color-brand-night` | The app icon's tile (Identity) | `#3b456d` | `#3b456d` |
| `color-brand-moon` | The moon on the app icon | `#fedf9b` | `#fedf9b` |
| `color-brand` | The brand's warm hue: where the reader is (Brand), never text or state | `#d35911` | `#da5e17` |
| `color-brand-tint` | The current navigation item's fill: a light tint of the brand, the raised surface in dark mode | `#ffe6dc` | `#23211d` |
| `color-room` | The Room's tint: its opaque fill, and its glass at `opacity-room` (Desk and Room) | `#f5f0e9` | `#0c0b08` |
| `color-series-1` to `color-series-6` | Chart identity, in this fixed order | `#418f96 #a47e21 #8d6dba #64903f #bb5383 #5e8db7` | `#63afb6 #cfa545 #a07fce #83b05b #e171a2 #76a5d0` |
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
- **Links** (the Link component and the link-variant button) are always underlined, offset 2, in every state, so a link never depends on its color alone. The line may be lighter than the words, never under 3:1 on its ground. Navigation controls mark themselves by place and form.
- **Brand.** `color-brand` marks where the reader is, in these places and no others: the current item of a Room's navigation, as its rail and icon, on a fill of `color-brand-tint`; the current tab, as its underline, and the current open view of a Topbar, along its top edge; the screen's lead panel, as a `size-rail` stripe along its top edge, on one panel at most; a Prompt's mark, and the mark before its command line, on a screen whose whole question is that Prompt; and the wordmark, as its slashes, and as its underscore while the pointer or focus is on it. It is never text, past those one-character marks, and never a state, and its tint fills nothing but the current navigation item, where it says the same thing as the rail.
- **Money.** In charts and bars, money out is `color-series-3` and money in `color-series-1`, and a balance is in `color-text`. In a list, money in carries a plus sign and the success tone, money out has no sign and the text color, and a transfer between one's own accounts is muted (Amount).
- **Contrast.** On `color-bg` and `color-surface`: 4.5:1 for `color-text`, `color-text-muted`, `color-accent`, the state colors and `color-brand-haze`; 3:1 for `color-border-strong`, `color-accent-fill`, `color-brand`, series and icons. Also 4.5:1 for `color-text-muted` and `color-brand-haze` on `color-surface-2`, a tone on its own tint, text and muted text on a 12% row, `color-accent-contrast` on `color-accent-fill` and `color-accent-fill-hover`, and `color-surface` on `color-danger`. Steps stay apart: at least 1.08:1 between surfaces, 1.1:1 for `color-border` on `color-bg`, 1.2:1 on `color-surface`.
- **Series** colors are identity, never state; a series takes a state tone only when it means good or bad, never both kinds in one chart. Neighbors stay distinguishable for color-blind readers, and every series stays apart from the filled action, the brand and the three states, so a bar never reads as a button, a mark of place or a verdict.

### Type

Line height applies to paragraphs only; everywhere else a line is the glyph height and is centered by its capitals (Axioms).

| Step | Size / paragraph line height | Use |
|---|---|---|
| `size-type-overline` | 11 / 1.4 | Wayfinding in capitals only: a navigation group, an eyebrow over a page title |
| `size-type-meta` | 12 / 1.4 | Meta, legends, captions, column heads, chips. The minimum outside capitals |
| `size-type-small` | 13 / 1.45 | A label that names a value, a field's label, supporting text |
| `size-type-body` | 14 / 1.45 | Compact body; buttons, tabs and menu items |
| `size-type-prose` | 16 / 1.55 | Roomy body; a panel's title; fields on touch |
| `size-type-title` | 20 / 1.3 | A section's or a dialog's title; a figure in a strip |
| `size-type-headline` | 28 / 1.25 | A page title, in `font-display`; a panel's lead figure |
| `size-type-display` | 40 / 1.2 | A screen's one lead figure, or a hero title in `font-display` |

- **Tracking.** Letter spacing follows the size by one rule, so no step's spacing is picked by hand: `min(0, a + b·e^(c·size))` em for a size in px, rounded to thousandths, with `a`, `b` and `c` stated in [tokens.json](tokens.json) under `$extensions` → `hazylua.self` → `tracking`. Large type is set closer, and the curve reaches 0 at the reading sizes, which keep the face's own spacing. Each step's result is its `tracking-type-<step>`; `node tools/tracking.mjs --write` writes them, and the check fails where one differs from the rule. A label's tracking in capitals is the component's own, outside the rule.
- **Families.** `font-sans`: IBM Plex Sans, then the platform's sans; everything read, money and figures included. `font-mono`: Lilex, IBM Plex Mono, then the platform's mono, with ligatures off; ids, codes and text copied as it came. `font-display`: IBM Plex Serif, for a page title and a hero title only. The wordmark is drawn (Identity), so it has no family. The families are served with the tool, never fetched from a third party, and a web font never replaces another after first paint: one that is not ready in time is skipped for that visit. Every face a screen uses SHOULD be preloaded with the page, so the first paint already has it and the skip never happens on a cold visit.
- **Weights.** 400, 500 and 600, each a face the tool serves, never one the platform makes up. 400 to read; 500 to press or scan: a button, a tab, a navigation item, a field's label, a column head, a chip, a figure; 600 for a title at `size-type-title` or under. Above it, size leads and the weight goes back to 400 or 500. A state never changes a weight. No ninth size.
- **Roles.** Page title: `size-type-headline`, `font-display`, 400, the screen's top heading. Section and dialog titles: `size-type-title`, 600. A panel's title: `size-type-prose`, 600. A hero title: `size-type-display`, `font-display`, with its letters set closer by `tracking-type-display`, -0.025em, at most one on a screen. A label that names a value (a stat's label, a field's label): `size-type-small`, sentence case, muted where its value follows. A column head: `size-type-meta`, 500, muted, sentence case. Wayfinding (a Room's navigation group, an eyebrow): `font-mono`, `size-type-overline`, 500, muted, in capitals with 0.06em tracking. A figure: the sans, 500, tabular, at `size-type-title` in a strip, `size-type-headline` as a panel's lead and `size-type-display` as the screen's one lead, its currency or unit at 400, muted and smaller, in its tone when it carries state.
- **Case and style.** Sentence case everywhere. Capitals only for wayfinding, in `font-mono` at `size-type-overline`, only in scripts that have case, and never for meaning. Decorative italics SHOULD NOT be used.

### Space and shape

- **Space** is one unit, `size-space`, of 4px, used at multiples 2, 4, 6 and 10. Multiples 0.5, 1, 1.5 and 3 are allowed only inside a component, never between components. Between components there are four distances: 8 for parts of one thing (controls in a row, a label and its control), `size-space-block`, 16px, for separate things (blocks in a panel, panel to panel, a frame's inset), `size-space-section`, 24px, for sections (a page's padding, its head to its content), and `size-space-group`, 40px, between groups of sections that each have a heading of their own. 12 is never a distance between components, because beside 16 the eye cannot read it as a level. The multiples are data, the space rule in [tokens.json](tokens.json) under `$extensions` → `hazylua.self` → `space`, which the check and every implementation read; the words here follow it.
- **Padding.** Nothing inside a container with a visible edge or fill touches or runs tangent to that edge: text, icons, glyphs, a select's chevron, a close button's mark. Each sits at least 6 from the block edges and 8 from the inline edges, so nothing feels pressed against its frame. A chip and a control of fixed height center their content on the block axis instead, and keep the 8 inline. Two marks side by side inside one frame, such as a value and a chevron, keep 8 between them too. A platform-drawn part that ignores the padding (a native select arrow) is replaced by the system's own mark.
- **Platform marks.** A component looks the same in every browser. A mark a browser adds on its own, outside what the component draws, is taken off or drawn with the system's values: the autofill tint (the filled value is the sign), number steppers, a search field's clear button, a second password reveal or clear button, the red glow on an invalid field (invalid is the component's own state), a focused button's inner dotted border, a disclosure triangle, and placeholders faded below `color-text-muted`. *Test: fill the sign-in form from a password manager in Chrome, Firefox, Safari and Edge; the field keeps its ground and text color in each.*
- **Ink past a line.** A line is 1em tall (Axiom 2), so descenders and accents reach past its box. A box that cuts what overflows it, by scrolling or clipping, leaves that ink whole: a scrolling line gets room above and below it that does not change its measure, a native control that cuts its own text gets the line height it needs, and a box without corners cuts a little outside its padding. *Test: put "Ágape gjpqy" in a Text control, a select, a Notice's detail, an Output and as the first line of a Panel's body, in Chrome and Firefox; no glyph is cut.*
- **Radius.** `size-radius-ctl` 4 for controls and chips; `size-radius-card` for frames (6 compact, 8 roomy); `size-radius-bubble` 8 for speech. Full rounding only for dots, rail bars, scrollbar thumbs, switches and tiny round buttons, never for buttons, fields or cards. Rounded frames never nest: a frame that fills a rounded frame or reaches its edge, such as a table or a work grid in a Panel's flush body, or a Notice across the top of a field's suggestions, is square and, where it fills its parent, drops its own border, because the parent's edge is its edge.
- **Edges.** A solid hairline by default. Dotted for a container with no fill of its own. Controls are not containers: they keep a solid outline. Dashed appears only on a chart's projected line and on the line where its history starts.
- **One inset.** In a frame, text, a table's end cells, an axis and a legend all start on the frame's padding, `size-space-block`, so the frame has one left edge.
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

- **`size-control-h`, 32px:** the height of a button or control in a form or a bar. **`size-control-h-sm`, 24px:** in a table's row, a panel's head, a filter's chip or a menu's footer, where it sits beside data and must not outweigh it. Neighbors share one of the two. A variant without a visible border keeps a transparent one.
- **`size-target-min`, 40px:** the minimum hit area on a coarse pointer. Buttons and links extend it invisibly; a text control grows to it, because its hit area is its box, and buttons in a row with it stretch to match. Icon buttons sit at least 12 apart on a coarse pointer, so their hit areas do not overlap.
- **`size-rail`, 3px:** the strip of one tone that marks state on an edge, and the brand's mark of place (Brand). A rail is a straight bar: the two corners at the edge it runs along are square, whatever the frame's radius, so it never bends into a crescent. *Test: zoom on a current Nav item and a Panel with a state; each rail's ends are square.*
- **Icons:** 12 beside small data, 16 in controls, 20 for a primary glyph such as send.

### States

| State | Look |
|---|---|
| Hover | A quiet control's border strengthens or its fill steps to `color-surface-2`; on `color-surface-2`, where that fill would not show, its border strengthens to `color-border-strong` instead. `color-accent` steps to `color-accent-hover` and `color-accent-fill` to `color-accent-fill-hover`; `color-danger` mixes 12% toward `color-text`; a link takes `color-accent-hover`. A disabled control does not react |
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
- **Blink.** The wordmark's underscore, on and off in equal halves of 1.1s with no fade between them, only while the pointer or focus is on the wordmark. Under reduced motion it stays on.
- **Spin.** A sending indicator turns while sending is real.
- **Decorations.** Declared choices that offset a technical look, never added by a screen: a Work grid's hatched gutters, in a shade of the ground. Each is an axis in its component's file. The lead panel's stripe is not a decoration but a mark of place (Brand).
- **Glow.** A tight colored halo that a few key elements MAY turn on: a 1px ring at 50% plus a 2px blur spread 1px at 30%, so it hugs the edge and never fogs the surroundings. It names a tone (accent, success, warning, danger) or is absent, MAY breathe slowly (to a 1px ring at 70% and a 3px blur spread 2px at 40%, over 2.4s), and never replaces a border. No glow reaches further than 4px.
- **Hatch.** Thin diagonal lines in a shade of the color they cross, never a foreign color laid over it: lighter on light ground, darker on dark. A work area, an empty StatusArea and a meter fill each hold their shade and spacing; a meter's warning bar is striped in a paler amber in light mode and a deeper amber in dark.
- **Reduced motion.** Under the platform's preference, loops stop and everything else takes 1ms. Nothing depends on motion to be understood.

### Icons

Never a Unicode character as an icon: a drawn vector icon or none. Icons are Lucide's, drawn from [icons/catalog.json](icons/catalog.json) on its 24 grid; a glyph Lucide lacks is drawn in the same grid and caps, and the catalog marks it as Self's. They take the text color and a round stroke of `size-icon-stroke` at every size, finer than Lucide's default, so a 12 and a 20 read as one family. Sizes are 12 beside small data, 16 in controls and 20 for a primary glyph. They sit 8 from a label (6 at small size) and share a center with their text. Decorative unless they stand alone; then they have a name from the catalog. Directional icons mirror in right-to-left; objects, logos, media controls and vertical arrows do not.

### Identity

Every tool carries the wordmark: the address `hazylua://` and its name, as a protocol starts an address. `hazy` is in `color-brand-haze` and `lua` in `color-text`; the slashes are drawn low, as tall as the small letters, the colon and first slash in `color-brand` and the second in the paler `color-brand-scheme-end`; then the tool's proper name, as data, in `color-text`. The accent is for action, so the wordmark does not take it.

- It is drawn, never set in a font: one vector image per address, composed from the shapes in [brand/wordmark.json](brand/wordmark.json), on a transparent background. The letters are Familjen Grotesk's at weight 500, as outlines, so a tool serves no font for them. How the shapes go together is in [brand/README.md](brand/README.md).
- A hyphen in the name is not drawn. The words before the last take `color-brand-haze` and the last takes `color-text`, so `hazylua://night-ledger` reads as two words by color. The address in words keeps its hyphen.
- The address in words goes with the drawing, hidden from sight, and is what assistive technology reads.
- A tool that stands apart from hazylua, such as an extension in a public store, leaves `hazylua` out and starts at `://`.
- While the pointer or focus is on it, an underscore in `color-brand` fades in after the name and blinks (Blink), as a terminal waiting for input. Its place is kept at rest, so what follows the wordmark never moves. It is not read out.
- It is never translated, mirrored or split across lines.
- It is the link home: at the head of a workbench's sidebar at `size-type-title`; or at `size-type-meta` above a centered title in a reading frame; or at `size-type-display` as the whole title of a Sign in prompt. A single-screen tool MAY let it be the whole title.
- The app icon of hazylua is [brand/hazylua-icon.svg](brand/hazylua-icon.svg): a crescent moon in `color-brand-moon` on a tile of `color-brand-night`, the same in both modes.

### Layout and density

- **Density.** Compact: `size-type-body` body, 6px cards. Roomy: `size-type-prose` body, 8px cards. Everything else is shared.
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

- **Wordmark.** The tool's identity and its link home, as Identity describes: at the title size at the head of a workbench's sidebar, at the meta size above the centered title of a reading frame, at the display size as the whole title of a Sign in prompt.
- **Dot.** A state at a glance, in a tone, always with a word or an accessible name. It pulses only while a live state is real, faster while connecting and faster still while reconnecting. A neutral dot is drawn in the color of a strong edge, because neutral has no color of its own.
- **Category.** A category's color, which is its series in every chart, and its name. A dot beside the words in a Ledger, a chip on a 12% tint in a Grid, a hairline pill in a Desk, and a 32 tile on a 10% tint with the category's glyph as a Desk row's lead. A category not yet chosen is a hollow dot with muted words. Beside a Menu item or a Nav item that says the name, the mark stands alone, its name read and not shown.
- **Avatar.** A person, as the initial of their name on a round tile in the brand's tint, in three sizes; its name is read, never shown beside it. It stands for the account in a Topbar or at a Sidebar's foot and opens what applies to them.
- **Spark.** A trend with no axis, always beside the number it trends. Scaled to its own range, so never compared by height. Missing values break the line. Newest at the inline-end; it mirrors. Beside a Delta it is a trend, with one tone for both, set by which way is good: up, down or neither. It sits on the ground or a sheet, never on a fill within a sheet, where its wash would not show.

### Actions

**Button.** It acts on something, or, given a destination, goes there with the same look. It is sized to its label, which never wraps and is never cut; a narrow place uses a shorter message.

| Variant | Use |
|---|---|
| Primary | The main action of a region; one per region |
| Secondary (default) | Every other action, on `color-surface` inside a hairline |
| Danger | Destroys something, after confirmation |
| Ghost | A quiet action in a band |
| Link | A light action |
| Icon | Close, reveal or open: one glyph, its name from the catalog |

Medium, `size-control-h` high, is the default size; small, `size-control-h-sm` high, is for a row action, a panel's head and a menu's footer. An icon button is always `size-control-h` square. An icon sits at the inline-start, before the label; a button that opens a layer ends with a chevron. Selected is marked by a border, or, on primary and danger, whose fill would hide a border, by an inner ring in the button's text color. Busy waves the border, or the label of a link, which has no border to wave. A copy action reports in its own label, which keeps the width of its longest form: "Copied" for 2 seconds, or "Copy failed" until the next try. Where copying cannot work it does not show, and its place stays.

### Fields

- **Field.** One value: its label above the control, an optional description, and its error. A placeholder never replaces a label. An error sits beside its control and clears when corrected, with no close button. A field that can fail keeps one empty line for it, so it appears without moving anything. A field with a limit shows its count against it, "188 / 250", under the control at the end; past the limit it says by how much, in words, in the danger tone.
- **Fieldset.** A group of fields under a legend, with an optional description.
- **Text control** (single line, multi-line, select, search). A typed or chosen value. Mono for paths, keys and ids; a number or an amount is in the sans with tabular digits. Sensitive values have a reveal button. A select draws its own chevron, which its value truncates before; under forced colors it falls back to the platform's arrow, and on touch it keeps the platform's list. On touch the control grows to the hit area and the roomy type step. A search is 240 wide with a muted magnifier at its start and, when it has one, its shortcut key in a hairline frame at its end. A short choice in a line of words, such as the rows a page holds, hugs its value; a search that leads a bar, such as a site's, is 360 wide.
- **Prompt.** A command line that asks for one value and takes it on Enter, for a screen whose whole question is that value, such as a password: a chevron in `color-brand` at its start (the place the reader types, Brand), the value in the mono, then at its end a reveal button when the value is secret and a small secondary button that submits, its words after the Enter key's glyph. 40 high, at the control's radius, with the Text control's outline, hover and focus. Its dots are set apart so a password's length reads at a glance.
- **Slider.** A value on a range, with the exact value beside it in mono and an optional tick at the recommended value. The thumb's ring shows whatever lies beneath, the track cut away behind it; without script, where the thumb's position is unknown, the ring is opaque. Larger on a coarse pointer.
- **Switch.** On or off, taking effect at once. State is position and fill. It always has a name.
- **Checkbox.** On, off, or mixed for a group partly chosen, applied when the form is sent. Its label is part of the target; in a table row the row names it, so its label is read and not shown.
- **Radio group.** One choice among a few, all shown, under a legend; arrow keys move the choice. Past about six options, a select reads better.
- **Upload.** The platform's file chooser filling a dotted box. Once loaded it shows the file's name and size in mono. Dropping a file works at the baseline.
- **Segmented.** Self's toggle: an exclusive choice among two or more, changing at once with no animation. Its options keep their own order, and the chosen one is raised in its place, so choosing never moves an option. Two options are the common toggle; past five, or where names are long, a select reads better. Its options are either form choices or links, each with its own address. It hugs its options, or fills its place with the options sharing the width. In a panel's head it takes the small control height, beside small buttons. An option can carry a count after its name, as a table's views do, in a badge that takes `color-accent` when chosen. Language names are written in their own language.
- **Autocomplete.** A field that suggests as the person types, asking several sources at once and saying where each stands, so a slow or failed source never reads as "no results". Each source moves through its own states, shown by a Source status: waiting while the query is too short or debounced, searching, slow past a second, answered with a count, empty, failed with a way to try again, cached when a saved copy stands in, and offline. A newer query supersedes the one still asked: its answers are dropped, never shown late. Arrow keys move through the options across sources, Enter picks, Escape closes. It is one of three looks.
  - **Grouped by source:** one Source group per source, each under its header with its status, in a set order, so answers landing never reorder the list.
  - **Source tabs:** a row of Source tabs, All first, each with its count or status, over one ranked list, and a thin progress line under the field that fills as sources answer.
  - **Status in the field:** the sources' state in the field itself, at its end, and the last answer shown stale, faded, until the next lands; new rows mark themselves for a moment.
  - Options still loading are bars where their text will be, so nothing jumps when a source answers. Under reduced motion the spinner stops and only the words change.
- **Option.** One result in an Autocomplete: a glyph for its kind, its name with an optional muted line under it, an optional figure at the end and, in a mixed list, the source it came from. Pointed at or chosen by the keys, it steps to `color-surface-2`. Stale, it fades; new, it carries a short mark. Loading, two bars stand over its room where its name and figure will be, so the list keeps its height.
- **Source status.** Where one source stands, in words with its mark: a muted dot waiting, a spinner searching, the warning tone and seconds when slow, the count when answered, "No matches" when empty, the danger tone and Try again when failed, and the age of a saved copy when cached; waiting, it says when it will ask. No two states share a look. Where room is short and a glance is enough, in a Source tab or at the field's end, the mark stands alone, its words read and not shown.
- **Source tab.** One source in the tab row, or All: its name, then its count or its Source status. The current one is raised; a failed source's name is in the danger tone.
- **Source group.** The results of one source, under a header naming the source with its Source status at the end, and under its options an optional muted line that says what the state means for them, such as why it failed and that the results above still stand.

### Filters

- **Date range.** The span of time a screen shows, as a button naming it in words, "1–16 Dec 2026", that opens the common ranges and two dates, from and to. Choosing a common range applies it at once; the dates apply together with Apply. The dates are the platform's date controls, so it works at the baseline and on touch.
- **Filter menu.** One thing a screen can be filtered by, as a button that says how many values are chosen and opens a list of checkboxes, each with how many rows it would keep, an optional search above them, and Clear and Apply below. Nothing changes until Apply. At the baseline it is a form whose layer is open in place.
- **Filter chip.** One filter in force, its key muted and its value, with a cross: the whole chip is the button that removes it. Every filter in force has a chip, so what is hidden is always said.

### Status

- **Chip.** A short label in a tone that never wraps. Mono for technical labels. On a tinted row or a `color-surface-2` band it sits on `color-surface`, its tint over that, so it never melts into the fill around it.
- **Delta.** A change: sign and value, no icon. Direction is carried by the sign and a hidden word; tone says good or bad, defaulting to up is good. Flat is neutral and has no sign.
- **Notice.** A message in a tone, on its tone's tint, with no hairline unless it is a failure and no rail: the tone's icon on its first line says the tone. A short title can lead it, at 500 in the text color. At most one way onward, a Link at the inline-end of its first line, names the fix ("Categorize them", "Open settings"). Announced politely. In conversation it starts with a keyword and ends with a fact.
  - **As a failure:** the danger tone, announced at once. An optional title, a message in clear language, technical detail on its own mono line, always a close button at the block-start and inline-end, and "Try again" when there is a path. On a screen it sits on a Veil over the affected region, or in a place reserved for it. In a stream it is the next item under the affected message. A new failure makes a new message.
- **Sync status.** Where the data comes from and how fresh it is, at the foot of a workbench's sidebar: a Dot, the source, its age, which keeps counting, and Sync now. A sync running makes the button busy and the Dot pulse; a failure takes the danger tone, says when the source last worked, and leaves the data showing, faded as stale.
- **Empty state.** What a region says when it has nothing to show: what is missing, why or what will fill it, and the next step, centered in a region that keeps its size. No tone and no close button, so it never reads as a failure.
- **StatusArea.** A small notice board with its own address, usually empty, holding at most one message. A message stays until another replaces it or it is wiped, by whoever sent it or by the reader's close button. There is no queue, no history and no timer, so a later message erases an earlier one: what the reader must not miss is a Notice, and a failure stays where it happened.
  - **Empty:** a place visibly reserved for something, hatched, with no text, framed as a work area is. It looks the same whether or not a message has ever been there.
  - **Message:** one piece, opaque over the hatch, the full size of the place, starting with a keyword in its tone, then the time it arrived and a close button. Space for the button is kept whether or not it shows.
  - **Size:** the place never changes size. A longer message scrolls inside itself and can take focus; it is never cut and never grows the place.
  - **Arrival:** `wipe` by default: the whole message, button included, sweeps over the old one or over the hatch from the reading start, and mirrors by direction. Wiping it away sweeps the same way and reveals the hatch. An area or a message can choose `roll` (the old message leaves upward as the new one comes in from below), `fade` (the entrance above), `words` (words appear in reading order) or `cut` (at once). Nothing inside a message moves or changes while it does. Words stay whole, so joined scripts keep their shapes. A new message interrupts one still arriving. Under reduced motion every arrival is a cut.
  - **Place:** a footer or a title band. In a header on a small screen it takes a row of its own.
  - **Baseline:** the first message is in the first render, and the close button is a form or is absent. A message is announced politely, once. Closing moves focus to the area.

### Data

Estimates and data health, wherever they appear: an estimate carries a tilde, is read aloud as "about", and has words around it saying it is directional; it never shows more digits than it has, and it is never rounded to look measured or presented as a total. Data health is a Stat of its own: what share of inputs meets the bar, or how much rests on one input, with one line in counts and the reason in a Popover. Past its limit it takes a tone.

- **Stat.** One figure: a label in sentence case, the value in the sans at 500 with tabular digits, an optional currency before it and unit after it, both muted, an optional Delta, optional content below. Three sizes: `md` in a strip, `lg` as a panel's lead and `xl` as the screen's one lead. Stats side by side share one frame as a strip: a Work grid of one row whose tiles hold bare Stats, so they share hairlines rather than floating as separate boxes; in a Panel a Stat is bare. Two columns when small, four when large. **Empty:** it keeps its place, with the word "None", muted, never a dash, plus the next step as a link where there is one.
- **Amount.** A sum of money in text or a cell, in the sans with tabular digits. Money in carries a plus sign and the success tone; money out has no sign and the text color; a transfer between one's own accounts is muted; a balance is in the text color with its own sign. The currency is shown where nothing near says it, such as a column's header.
- **Data bar.** A magnitude beside its number in a cell: a bar from the start in the series color of money out or money in, scaled to its column's largest value, with an optional tick where the value stood in the period before. It is not read; the number beside it is.
- **Meter.** A load against a whole, in a tone: warning and danger past set loads, and under them accent, or success where low means healthy. Optional caption row, ticks and glow. In a table cell: a bare bar with the number beside it. Assistive technology reads the number.
- **Table.** Rows of values under their headers, which are sentence case, muted and at 500, on no fill. Its first and last cells start on its frame's inset, so in a Panel it shares the panel's edge. Each row can take a tone of its own, as a verdict does, shown as its tint. Text at the start. Numbers and their headers at the end, numbers in the sans with tabular digits and never wrapping, a sum or a count at 500. Cell values are isolated so columns stay under their headers in right-to-left. Every row lays its cells in the table's grid of columns: a lead column for a row's Checkbox, number or category tile, the name, which takes two shares of the width left over, one column per value, each a share, and an end column for the row's actions, so a column's header, values and total line up. Only the grid scrolls sideways, never the page. It keeps its main column readable; truncate only secondary text, which is muted. Inside a Panel, the panel frames it. The caption, a padded row above the header, says what the table shows and, when sorted, its order in words; an arrow on the sorted column's header points the way it runs, and an unsorted column keeps the arrow's room. The total row's numbers are in the text color under a stronger line, its word muted. A short list whose columns say what they hold on their own, such as a name, its category and an amount in a panel, may leave out the header line. The parts around the rows are components of their own: a Table toolbar above, a Table footer below, a Table detail in an open row, a Category in a cell.
  - **Looks:** one markup, three looks, chosen per table. **Ledger**, for reading and checking: hairline rows 40 high, the same hairline under the header, groups by day with each day's net, and a 3px `color-accent` rail on a chosen row. **Grid**, for editing in place: a cell grid 32 high at `size-type-small`, every column between hairlines, row numbers in a lead column on `color-surface-2`, the name pinned while the grid scrolls, a glyph and a menu on each header, a 2px ring on the cell with focus, the cell being edited raised on the pop shadow, and a footer that is a status bar summing the chosen rows. **Desk**, for acting on one row at a time: rows 56 high with a category tile and two lines of name, the page's ground under the pointer, the row's actions shown only under the pointer or focus, and rows that open in place onto a Table detail, which starts under the name, with a chevron at the row's end that turns down while it is open.
  - **Sort:** the header is a link, the state is exposed, an arrow shows it, and the caption says the order in words. Text sorts by locale.
  - **Live:** a table whose values change while it is on screen fixes its column widths, so a value never moves a column. A feed that rolls keeps a set number of rows from the start, and values change in place.
  - **Groups:** a band 32 high across the table on a fill a step from the rows, its name at 600 and its rollups in their columns, muted at `size-type-meta`, so the table can be read closed. Rendered open; collapses at the baseline; sorted within each group. A ledger groups by day or month, newest first.
  - **Selection:** where rows can be acted on together, each row carries a Checkbox in its lead column, its label read and not shown, and the header's Checkbox chooses every row, mixed when some are. A chosen row takes an 8% tint of `color-accent`, and the Bulk bar takes the toolbar's place with what can be done to them. Choosing never moves a row.
  - **Loading:** a row still loading shows a bar of `color-surface-2` in each cell, where its values will be, so the table keeps its height when they arrive.
- **Chart.** For change over time; one number is a Stat, and a few values are a table with Meters. One value axis, never two. The axis keeps zero, except a line about change; an area always does. Ticks are clean steps. A chart never gets its own scrollbar.
  - **Kinds:** a line joins each value to the next, for a rate or a measure; a step holds each value until the next, for a level that changes at moments, such as a balance.
  - **Marks:** a wash only under a single series. A dashed line is a projection, and it starts from the last measured value. A gap in data breaks the line.
  - **History:** a chart spans the data that exists and never invents what came before it. Where the data starts inside the chosen range, a dashed upright line marks the day, with "History starts" beside it, and nothing is drawn before it: no flat line at zero, no hatch.
  - **Color:** a series number stays with its entity whatever the filter. Past six, fold into "Other" or split into small charts. Forms where any two marks can touch carry three.
  - **Text:** text tokens only; a short line or dot beside it carries identity. Axis and dates are in the sans with tabular digits. Label ends and extremes, never every point; if end labels would overlap, drop them all.
  - **Parts:** a legend above the plot for two or more series, where a dashed series has a dashed key. A caption saying what a point means and when it was taken. A table twin one click away, also at the baseline.
  - **Tooltip:** only as an enhancement, and only a copy of what the table holds: a 1px crosshair snapping to the nearest position, one tooltip listing every series, value strong and name muted. The same from the keyboard, with arrow keys moving visually in either direction.
  - **Direction:** marks mirror; text never does.
- **Table toolbar.** What acts on a whole table, above its grid: views or a search at the start, how many rows and the table's own actions at the end, and the filters in force, each a Filter chip, on a line of their own. Its look follows the table's. A search in it is a Text control of the `search` kind, with its shortcut key.
- **Table footer.** What a table says about all its rows, under its grid: how many, which page, how many rows a page holds, and figures about the chosen rows, a name muted and its value in the text color. Under a Grid it is a status bar 28 high on `color-surface-2`, in the mono.
- **Table detail.** What an open row holds that its cells have no room for: terms over their values, side by side in equal columns, bank text and ids in the mono, and the row's actions at the end.
- **Description list.** Labels and their values, one pair to a row, as a details pane, an order summary or a file's metadata shows them: the label muted, the value beside it, every value starting on one edge. No leaders and no total; a total is a Table's total row.
- **Timeline.** Events in time order down a hairline, each a Dot on the line with its time in mono, its name and an optional sentence. An event's tone is carried by its dot and the dot's word only; its text stays neutral. Oldest first unless the screen says otherwise. New events arrive at the end of the list, which grows without moving the events above.
- **Output.** Generated text to take away, selected whole with one click. It does not wrap, because a line broken at a hyphen misreads; it scrolls inside itself and can take focus.

### Containers

Dialog, Popover, Drawer and Menu, and the layers of a Filter menu and a Date range, are floating layers: each lies over the page in its own layer and opens at the baseline where the platform allows; otherwise it is its own page. Escape closes each, and focus returns to what opened it. A press outside closes a Popover, a Drawer or a Menu, never a Dialog, which waits for its decision.

- **Page.** What a frame's content area shows: the screen's title in `font-display`, an optional line under it and its actions, a lead for what applies to the whole screen (a notice, the filters, the views), then the content. It has two looks, and a tool keeps to one. Sheet, the default, makes the whole area one `color-surface` sheet from the frame's edge to the window's, with the title on it. A table on a sheet lies straight under the title with no heading of its own when it is the screen's one content, since the title already names it; anything else is in Sections. The sheet's inset is the table's cell inset, so the title, the toolbar and the first column start on one line. Panels sets the title on the ground and each part of the content in a Panel of its own, for a screen whose parts are separate things. A Page brings its own padding, so the area that holds it has none.
- **Section.** A titled region of a Page's sheet: what a Panel is on the ground. A hairline over it parts it from the head or the section before it, and it has no frame, fill or rounding, because the sheet is the frame. It lies only on `color-surface`; on the ground the same content takes a Panel. It holds what a Panel holds, on the sheet's inset, and a table in it runs to the sheet's edges. Its title may be read but not shown where the content says what it is, such as a row of stats.
- **Section pair.** Two Sections side by side on a sheet, with a hairline between them, equal or the first twice as wide, as a chart over time beside the list it explains. They stack where the pair is narrow.
- **Panel.** A titled region of a tool: one frame, its title at 600 and actions at the top, an optional line under the title, and its content below, all on one inset, with no band and no box inside. Its title truncates to one line; title, state chip and actions share the head, which wraps before anything overlaps. Its body has no padding when it holds a table, whose cells keep the same inset. The screen's lead panel carries the brand's stripe (Brand). Optional: a rail and chip for state, a wave on its border while loading, a glow, a close button where it can be dismissed. A card arriving in a stream enters at `duration-enter`. At a layer's edge, as a Drawer's content, it has no frame of its own and its title band stays in view while it scrolls.
- **Dialog.** Blocks for a decision, over `color-scrim`. Actions at the inline-end, the secondary before the primary. A long body scrolls; title and actions stay. It keeps a margin from the page's edges on a small screen.
- **Popover.** A short explanation, opened by a small round button beside what it explains. It opens against its button, or centered where there is no room. It works on touch, where hover does not. Its button's hit area reaches 4 past its circle on a fine pointer, because it sits within text, and is the full hit area on a coarse one.
- **Drawer.** Read beside the page, at its inline-end edge, over `color-scrim`; the full width where the page is narrower. It holds a Panel at the edge, with a close button in its title band. Its only edge is the hairline facing the page. Release notes are a drawer opened from a version chip beside the wordmark: each release a mono version and date and one line of what changed.
- **Veil.** Covers a region whose content is about to change or cannot be trusted, so the change happens out of sight and nothing around it moves. A layer exactly the region's size, with no blur, appearing at once. What is under it stays faintly visible and cannot be reached. It carries a word for what is happening, waving, on a label, or a Notice, opaque and lifted. Either sits at the block-start of the region and stays in view while it scrolls. Only the affected region is covered. It goes when the change is done, and the new content is simply there.
- **Work grid.** Panels or things set side by side to compare, as tiles on an explicit grid, so they do not stack frame inside frame. Every cell holds a tile, an empty one included, so every cell is drawn, and the grid has no padding inside. Its lines are soft, halfway between a hairline and the sheet, because they divide one surface rather than frame separate ones; its outer edge is the same line. Its columns are a fixed count, or as many as fit for tiles of one kind. Past a narrow place it grows to its content and the place scrolls, as a table does.
- **Work grid tile.** One cell of a Work grid, filling it to the lines: a card's fill with no frame of its own, and the padding a filled container keeps. It holds what would otherwise be a card of its own. A tile lies on the ground where what it holds must be seen where it usually lies, and in a band's fill where it names a row or a column.
- **Work area.** Where a function needs an enhancement: a hatched frame and, centered, a localized message saying so. It is information, not an error: no close button, never a toast. When the function runs, hatch and padding go and its result fills the area. Inside a Panel, the panel frames it.

- **Bulk bar.** What can be done to the rows chosen in a Table: how many are chosen, the actions as small buttons, and Clear. It takes the place of the table's toolbar, at the toolbar's height, when the first row is chosen, and stays in view while the table scrolls, so choosing moves nothing. At the baseline the choice is a form and the actions are its buttons.

### Menus

- **Menu.** A list of choices that floats from the component it is attached to, its trigger: a button, or a Menu item for a submenu. It opens 4 below its button, its inline-start edge on the button's, and above it where there is no room below. Arrow keys move through its items, Home and End reach the ends, and typing a letter moves to the next item starting with it. Choosing an item that acts or goes somewhere closes the whole menu. It holds choices only: a short explanation is a Popover, and a form is a Dialog or a Drawer. Its items are links and buttons the baseline can reach in order, so it works before any enhancement loads.
  - **Submenu:** a Menu placed among another menu's items, its trigger a Menu item that leads to it. It opens beside its menu at the inline-end, its first item level with its trigger, and mirrors. ArrowRight, Enter or a press opens it with focus on its first item; ArrowLeft or Escape closes it and returns focus to its trigger. One submenu is open at a time. Under the container cut or on a coarse pointer, where a menu beside a menu does not fit or hover cannot reach it, it drills in instead.
  - **Drill-in:** the chosen item's choices replace the menu's items in place. The layer keeps its place and its inline-start edge, and does not animate. A header above the items is the one way back: a back glyph and the name of the item drilled into, a single crumb, and from the third level a muted path under it so the reader knows how deep they are. The layer itself never scrolls: what does not fit is paged, so a submenu beside it is never clipped by its parent. Back, ArrowLeft and the header return one level, with focus on the item drilled into; Escape closes the whole menu.
  - **Long levels:** a level with more items than fit is shown a page at a time, eight by default: a filter above the items narrows every page, and a pager below says which page in words, "1–8 of 23", with previous and next. Paging keeps the layer's size, so the menu never jumps.
  - **Sheet:** on touch and under the container cut a menu rises from the window's foot as a sheet, the window's width, its top corners rounded, with a handle at its top and, under it, a dot for each level drilled through, the current one longer. Its header names the level, with Back at the start and a close button at the end. It drills in and never opens beside. A press on the scrim or a swipe down closes it.
- **Menu item.** One choice in a Menu, full width at the control height: an optional icon or a Category's mark, its name, an optional current value muted at the inline-end, and a chevron where it leads to a submenu or drills in. The value already chosen carries a check in the accent at its end. Hover, focus and an open submenu step its fill to `color-surface-2`; nothing changes its size. A destructive item is in the danger tone and asks for confirmation.

### Navigation

- **Link.** Going somewhere, named in a few words, taking the type and line height of the text around it. In running text it is the accent over a lighter line of it; where it names a row, a cell's figure or a place in a list it keeps the text's own color and weight over a line in a strong edge, so a column of names stays one column of text. Pointed at, it turns `color-accent-hover` and its line thickens to 2, which moves nothing. Its words wrap only where its place is narrower than they are, as a long name in a table's row does. A link that leaves the tool ends with `external-link`; one that stays never does. An action is a Button, even one that looks light.
- **Tab.** One view of a tool, as a link with its own address, at 500. Current is marked by an underline in `color-brand` and full text, hover by an underline in a strong edge; neither changes its weight. It never wraps.
- **Tabs.** The views of a tool, under the page's head on a hairline, one current. The row scrolls inside itself rather than wrapping, with room for a focused tab's ring.
- **Nav item.** One place in a Room's navigation, full width at the control height: an optional icon, its name at 500, an optional count at the end, a rail at the start. The current place takes the brand's tint as its fill and the brand's mark on its rail and icon. Hover and selection change its fill, rail and text color, never its size. A workspace sidebar uses the larger size, 36 high with a card's rounding. In a rail it shows only its icon, its name read and not shown and its count hidden.
- **Pagination.** A long table a page at a time: previous and next, and between them the page numbers, the current one on `color-surface-2`, with an ellipsis where pages are left out. Previous is disabled on the first page and next on the last.
- **Tab bar.** A tool's places on a phone, along the bottom edge in the Room, in place of the sidebar: two to five Tab bar items, each an icon above a short name, the current one marked by the brand along its top edge. Places past four are reached from the last item, More, which opens the sidebar as a Drawer.
- **Breadcrumbs.** Where a page sits, as the path to it: each place above it a link in the muted color, a slash in a strong edge between them, and the page itself last in the text color, not a link, with an optional chevron that opens its sibling pages in a Menu. A long path keeps its first and last places and truncates the ones between.
- **Topbar.** The band across the top of a tool, in the Room, 48 high with a hairline under it: the wordmark, where the reader is, a search with its shortcut key, and what applies everywhere at the inline-end. It is one of three looks, chosen per tool.
  - **Breadcrumb bar:** the wordmark, then Breadcrumbs to the current page; the search and the account at the end. The quietest; the page's title stays in the content.
  - **Command bar:** 40 high and dense, for keyboard-first tools: the wordmark, a wide command search in the middle with its shortcut, and under the bar a row of View tabs, the views the reader has open.
  - **Two tiers:** the sections of a product as links on top, the current one marked by the brand, and under them the page's own tier: its title, its views as Tabs and its actions.
  - Under the window cut the middle goes and the search becomes a button; the places move to a Drawer.
- **View tab.** One open view in a command bar's row of views: a glyph, its name, a dot while it holds unsaved work and a button that closes it. The current one lies on the sheet with `color-brand` along its top edge and joins the content under it; the others lie in the Room.
- **Sidebar.** The Room at a tool's inline-start, full height, with a hairline facing the content: its head, an optional search, its places and, at its foot, the status. It is one of three looks, each of which shrinks to a 56 wide rail of icons.
  - **Grouped list:** the wordmark at its head, the places as Nav items under group names, the status at its foot. Closest to the workbench frame.
  - **App rail and tree:** a rail of the app's areas as icons beside a panel of Tree items for the current area, with sections that fold, for tools with deep places such as accounts under institutions.
  - Its foot may hold the account: an Avatar, the person's name and a button for what applies to them. Closed, the panel takes no room and only the rail, or nothing, stays.
  - **Workspace:** a Workspace switcher at its head, larger Nav items, and the content beside it on an inset card. On a phone it is a Drawer.
- **Tree item.** One row of a Sidebar's tree: a section that folds, with a chevron that turns while it is open, or a place in it, inset by its depth, with an icon and an optional figure at the end in the sans with tabular digits, such as an account's balance. The current place takes the Nav item's brand marks.
- **Workspace switcher.** The workspace a tool shows, at a Sidebar's head: its initial on a tile in the action fill, its name and a muted line about it, and a chevron that opens the others in a Menu.
- **Footer.** The band at the foot of a tool or a page, in the Room. One of three looks.
  - **Status line:** 28 high, pinned to the window's foot, Status items at the start and the end, in `size-type-meta`; what applies to the whole tool, as an editor's status bar shows it.
  - **Columns:** at the foot of a site's page, after the content: the wordmark with a line about the site, then columns of links under headings, then a bar with the license and the version. Under the window cut the columns stack.
  - **One line:** a single line under the content: the license or the owner at the start, a few links at the end.
- **Status item.** One segment of a status line: a Dot or a glyph, a fact in a few words, and when there is more about it, the whole item is a button that opens it. Its tone says when it needs attention: a source that failed to sync takes the danger tone. Mono for versions and ids.

### Extensions

- **Chat** ([extensions/chat/](extensions/chat)). Conversation, Message, Message meta and Composer, and the Reading frame pattern, for tools built around a conversation.
  - **Conversation.** The column of a conversation: messages and a meta line where something about the conversation changes. New messages are announced politely.
  - **Message.** *User:* a bubble at the inline-end. *Assistant:* no bubble, filling the column; emphasis never takes a heavier weight. Each takes its direction from its content. Hierarchy comes from alignment and background, not avatars or colors. Pieces attached to a message sit a set gap apart.
  - **Message meta.** A line about the conversation rather than in it, centered between two hairlines; technical values in it are mono.
  - **Composer.** Where a message is written and sent: a band with one field and a one-sentence footnote. The field is one bordered box: the message on top, growing to eight lines and then scrolling, and under it a toolbar row with optional tools, such as attach, at the inline-start and the send button, a square, at the inline-end, so send sits by the end of the message however long it grows. Empty or sending, send drops to a quiet fill with a muted icon rather than fading, under the pointer too. It sends at the baseline and is never disabled in the first render. While sending: an indicator, a changed name, no duplicates, and the text stays until sending succeeds.

## 7. Patterns

Every pattern is defined in [patterns/](patterns), in a file named for it (Workbench frame is `patterns/workbench-frame.json`), in the shape [schemas/patterns.schema.json](schemas/patterns.schema.json) gives: its parts and regions, what each region accepts, its layout and how it adapts, its states, its relations and the rules it applies. Its entry here says what it is for and what it does that is not yet data; it states no value its file holds.

### Frames

- **Workbench frame.** A tool people work in, led by its Sidebar (look list): the wordmark at its head, its places as Nav items under overline group names, and the Sync status and the places every screen leaves for last (settings, signing out) at its foot. Beside it a Page scrolls alone, on a sheet by default. There is no top bar and no footer, so the content starts at the top of the window; a screen that needs them takes the Topbar frame. Under the window cut the frame is one column that scrolls as a page: a bar with the wordmark and the source's state with Sync now, which scrolls away, the content, and a Tab bar fixed along the bottom edge holding the places used most; its last item, More, opens the Sidebar as a Drawer, with a close button in its head. The frame keeps clear of a phone's notch and home indicator.
- **Sign in.** The screen shown before a person is known: the wordmark over one Panel, centered in the window. Nothing else is on the screen, so the panel is roomier than one among others, its title takes the title step, and its one action takes the panel's width at 40 high.
- **Sign in prompt.** The same screen as a command line, for a tool that asks only a password: the wordmark at `size-type-display` as the screen's whole title, the command it waits on in the mono with a dollar sign in `color-brand` before it, one Prompt under it, a Notice when the last try failed and one line on what happens next, in a column 440 wide at most, its starts lined up, centered in the space over a status line at the window's foot. No card: the Prompt is the screen's only control. The status line says only what is true before anyone is known, such as that no one is signed in, the address and the time.
- **Topbar frame.** A site, or a tool whose places fit in a bar, led by its top bar: a Topbar across the top, an optional Sidebar under it at the inline-start, the content beside it, which scrolls alone, and a Footer across the foot. A tool takes a status line, which stays pinned; a site takes columns or one line, at the end of the content. It is the workbench frame's alternative, never mixed with it: a screen has one frame. Under the window cut the sidebar becomes a Drawer opened from the top bar.
- **Reading frame** (chat extension). A tool people read in: one gutter throughout, a header with the menu button, which opens a Menu, a centered title under the wordmark, a context chip and a new-item button. On a large screen the frame is centered and an aside repeats the facts the stream tells on a phone. The reading column keeps its measure. Preferences stay reachable on a phone through the menu.

### Compositions

- **Form.** Several values asked for at once: fields in reading order, grouped under legends where they belong together, then the actions. A failure of the whole sits above the actions, and nothing entered is lost.
- **Confirmation.** A Dialog before what cannot be undone, naming the thing and the outcome. The safe way out comes first; the action is in the danger variant when it destroys something.
- **Preferences.** Theme, mode and language are ordinary form choices, stored where the first render can read them, so they apply with no flash. Enhanced, they apply at once. The theme choice appears only with two or more palettes. A pseudo-locale is never offered to users.
- **Inner navigation.** A detail layer covers the content while the main view stays live beneath it. It wipes from the inline-start edge and reverses to leave. Back, history and Esc close it, and focus returns to what opened it.
- **Verdict table.** Each row carries one verdict, computed once. The row's tone, its tint, a Dot, a Chip with the word and a Delta for the distance from the threshold all take that tone. Everything else on the row stays neutral, including any trend. A row with no verdict to act on has no tint. On a narrow table the word moves beside the name.
- **Threshold.** A Slider in a Field. Beside it: the exact value; a "Recommended" chip, or a button naming and returning to the recommended value; the outcome as a chip. Results update as it moves when enhanced, and on an explicit apply otherwise.
- **Ranges and filters.** One bar above everything it scopes: an optional search, the Date range, one Filter menu per thing it can filter by and actions at the end, then a Filter chip for each filter in force and a way to clear them all. Every choice is part of the address. A choice of two or three may be a Segmented of links instead of a menu. Durations come from the locale's formatter.
- **Reading column.** Content read top to bottom, in one column of at most 600 in the middle of the content area: a muted line saying where the page sits, its heading, and the text at the prose step. A table or a chart that needs the room breaks out to 880 on the same axis; the text around it stays in the column, which picks up again under it with its own heading.
- **List and detail.** A list and the item picked in it, side by side: the list, 340 wide with its filter on top, keeps its place and scroll while the detail changes. The detail has its own top line, Back and the item's id at the start and its actions at the end, then the item's name with its figure on the same baseline, its views as Tabs and its fields. Nothing picked, the detail holds an Empty state. Under its container cut the detail covers the list, as Inner navigation does, and back returns to the list with focus on the item.
- **Panel grid.** An overview: the page's head with its range and main action, a row of Stats, then a wide panel beside a narrow one, two columns to one, as a chart over time beside the list it explains, then a band across every column for a table, and panels of equal weight as many columns wide as fit. Each row's cells take the row's height. Under 768 the pair stacks.

### Behaviors

- **Request states.** Model initial, loading, success, empty and failed. Feedback sits beside the action or region. Background updates are discreet and keep content usable. Only the waiting region is blocked. A region that will change size when its data arrives holds that size while loading, or changes under a Veil. Empty says what is missing and what to do, and looks different from a failure. A failure keeps what the user entered. In conversation: "Replying…" in place of the next message, with Stop when cancellable; history loads as `color-surface-2` blocks shaped like messages, without a shimmer; an empty conversation has one guiding sentence and at most three suggestions.
- **Live data.** A dot and a word for the connection, centered on one line; the word waves while connecting. On loss: last values stay faded, the word changes, and a failure Notice on a Veil gives the endpoint in mono with retry and close. Never blank the screen. A mismatched data version goes in a StatusArea, and is not a failure. Pausing a view does not pause the feed.
- **Polled data.** A status line names the source in mono and its age, which keeps counting. On a failed refresh, the line says so in `color-warning`, content fades, and a failure Notice on a Veil offers a retry. A retry shows the Veil with a word until it ends. Closing the Notice does not clear the stale state; only a good refresh does.
- **Narrow screens.** Secondary columns hide first, under the container cut of the table's own width. Shorter labels are separate catalog messages, never cut words. A name drops a prefix its group row already shows.
