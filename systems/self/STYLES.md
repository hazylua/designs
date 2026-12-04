# Design specification

The single source of truth for the visual and behavioral identity of hazylua's tools. It names no technology and holds on any platform; an implementation translates it and may not change it. Names in `code` are design tokens, whose values are in [tokens.json](tokens.json) and the files [tokens.resolver.json](tokens.resolver.json) combines with it ([README](README.md)). A token's name starts with the kind of value it holds, `color-`, `size-`, `line-height-`, `opacity-`, `duration-`, `ease-`, `font-` or `shadow-`, and the rest names its role; a type size `size-type-<step>` has its paragraph line height in `line-height-type-<step>`. A new token is named the same way. Sizes are device-independent pixels.

## Summary

This system makes sleek, dense working tools that look like precise instruments and tell the truth. Flat surfaces in three steps, hard edges, light rounding, monospaced data and five tones give it its look: neutral greys with ink as the only accent. It is one style at two densities, compact for tools and roomy for conversation. Two axioms outrank everything else: nothing shifts, and text outside paragraphs has no line height.

## 1. Philosophy

- **Exact.** It looks like a precise instrument: flat, crisp, dense, with every edge and number deliberate.
- **Honest.** It never claims more than it knows, about state, progress, freshness, certainty or failure.
- **Unassuming.** It assumes nothing about the reader's software, language, direction, pointer, motion preference or screen.

## 2. Axioms

They hold everywhere and outrank every other rule here.

1. **Nothing shifts.** Adding content or information to a screen or container never moves what is already there: nothing is pushed, nothing overflows, no scrollbar appears. New content arrives in one of four ways. Its place is **reserved** before it exists. A **Veil** covers the region to say a change is coming, and the change happens under it. The region is **cleared** first, and the new content takes the cleared space. Or it **floats** above, as a floating layer does. A label that changes keeps the width of its longest form, and a scrolling region keeps room for its scrollbar. Two things may grow, because nothing the reader is looking at moves: the end of a stream, and something the reader opens on purpose. *Test: trigger every message, failure and state change on a screen; nothing else on it changes position or size.*
2. **Text outside paragraphs has no line height.** A label, value, title, control or cell adds no space above or below its text. The container sets the space and centers the text in it, so the text lines up with whatever sits beside it, across or down. Only a paragraph, running text meant to wrap, keeps the line height of its type step. Stacked text is separated by a set gap, not by leading. Where a platform's line box would collapse at zero, so that a box sized by its text loses its height or wrapped lines overprint, the line is exactly the glyph height (a line height of 1), which adds no space either. *Test: put two different-sized pieces of text in neighboring boxes; each is centered in its box, and no gap between stacked text depends on a font's line height.*

## 3. Principles

**Exact**

1. **Quiet by default.** Flat surfaces, nothing imitating a material, gradients rare. Every mark stands for data or an action. One accent serves interaction; green, amber and red mean state and nothing else. Small flair is welcome when it says something; a glow is off by default. *Test: remove a decoration; if nothing is lost, it should not be there.*
2. **Depth is a step, not a blur.** Layers separate by surface step, hairline and hard-edged shadow. A band is never the color of what it frames. A container the same color as what it sits on has a dotted edge. *Test: every edge is visible at a glance, and only a glow blurs.*
3. **Compact and exact.** Light rounding, light padding, few sizes. Hierarchy comes from weight and tone, not size: a muted label over a heavy value, leaders from label to value. Neighbors share a height, things on a line share a center, and text of different sizes shares a baseline. Things in a column share an edge: in a list of labelled values the labels take the width of the longest, so every value starts on one edge whatever its label's length, and numbers end on one. *Test: nothing under 12px, neighbors at one height, a mixed row on one center, and a column of labelled values on one edge.*
4. **Data is set as data.** Numbers and quantities, ids, hashes, hosts, URLs, paths, versions, times, tickers, codes, commands and log lines are mono, tabular, left-to-right and isolated. Prose, names and labels never are. *Test: a value never reorders inside a right-to-left sentence.*
5. **One meaning, one form.** A closed vocabulary: five tones, one focus ring, one rule for selection. Equivalent things look equivalent, and color is never alone. *Test: cover the color; the state is still readable.*

**Honest**

6. **Say what is true now.** Every request shows its state, and loading, empty, failed, stale and done all look different. Motion runs only while its state is real, and progress is never invented. A failure stays where it happened until dismissed; it is never a toast, and closing it erases nothing. *Test: cut the connection mid-request; loading, failed, stale and empty each show, and none looks like success.*
7. **Help the decision.** When a screen exists to decide, it says what the numbers mean, how far to trust them and what to do next. Estimates look like estimates, data states its source and age, and a verdict has one tone and a word. *Test: nothing on a row argues with its verdict.*

**Unassuming**

8. **The baseline needs nothing.** Content, navigation, forms and preferences work before any enhancement loads and with no optional service. Enhancement adds speed and never moves or removes anything. What truly needs an enhancement says so in its own place, and the rest keeps working. *Test: with every enhancement off, the screen still works.*
9. **No language is the default.** All text comes from a catalog, formats follow the locale, layout mirrors by direction, and containers have room for 40% more text. *Test: it holds in a right-to-left locale and in a pseudo-locale.*
10. **Everyone reaches everything.** Keyboard access, one visible focus ring, a 40px hit area on coarse pointers, contrast minimums, reduced motion, and the same paths on small and large screens. Edges and words survive when the platform forces its own colors. *Test: no pointer, preference or screen size loses a function.*

## 4. Foundations

### Color

Colors are set only by a theme. A theme defines every value below for light and dark, and changes nothing else. Theme and mode are separate choices; mode is light, dark or system. `neutral` is the default and only theme.

| Token | Role | Light | Dark |
|---|---|---|---|
| `color-bg` | Ground: what the page rests on | `#f1f1f1` | `#0b0b0b` |
| `color-surface` | Sheet: where content is read | `#ffffff` | `#181818` |
| `color-surface-2` | Fill within a sheet: title bands, hover, tracks, neutral chips | `#e6e6e6` | `#272727` |
| `color-border` | Hairline that separates | `#d4d4d4` | `#363636` |
| `color-border-strong` | Control outlines, dotted edges | `#858585` | `#7a7a7a` |
| `color-text` | Main text | `#111111` | `#ededed` |
| `color-text-muted` | Secondary text; nothing lighter exists | `#636363` | `#a3a3a3` |
| `color-accent` | Link, selection, progress, primary action, focus ring | `#111111` | `#f5f5f5` |
| `color-accent-hover` | Accent under the pointer | `#3a3a3a` | `#ffffff` |
| `color-accent-contrast` | Text and marks on accent | `#ffffff` | `#111111` |
| `color-success` | Good | `#25683f` | `#6cc493` |
| `color-warning` | Needs attention | `#835a00` | `#e0b24d` |
| `color-danger` | Bad; destructive | `#b3261e` | `#f0807a` |
| `color-brand-haze` | "hazy" and "://" in the wordmark | `#5b6270` | `#d1d5db` |
| `color-series-1` to `color-series-6` | Chart identity, in this fixed order | `#2a78d6 #c23a86 #6f7d00 #6250d6 #c2570c #008f8f` | `#3987e5 #d95c9f #8f9e12 #9085e9 #d9711f #00a6a6` |
| `color-scrim` | Behind a modal layer | Black 45% | Black 45% |

- **Tones** are neutral, accent, success, warning and danger, with no others and no synonyms. A tone is a word, not a token: its color is the token `color-<tone>` (`color-accent`, `color-success`, `color-warning`, `color-danger`), and neutral has no color of its own (see Tint). By meaning: waiting or no state, in progress or emphasis, good, attention, bad. The words shown belong to the app. A toned component with no tone is neutral.
- **Tint.** A tone's background is 12% of its color behind text in its color. Neutral is `color-surface-2` behind `color-text-muted`, and its rail is `color-border-strong`.
- **Links in running text and the link-variant button** are always underlined, offset 2, in every state, because an ink accent would otherwise blend with text. Navigation controls mark themselves by place and form.
- **Contrast.** On `color-bg` and `color-surface`: 4.5:1 for `color-text`, `color-text-muted`, `color-accent`, the state colors and `color-brand-haze`; 3:1 for `color-border-strong`, series and icons. Also 4.5:1 for `color-text-muted` and `color-brand-haze` on `color-surface-2`, a tone on its own tint, text and muted text on a 12% row, `color-accent-contrast` on `color-accent` and `color-accent-hover`, and `color-surface` on `color-danger`. Steps stay apart: at least 1.08:1 between surfaces, 1.1:1 for `color-border` on `color-bg`, 1.2:1 on `color-surface`.
- **Series** colors are identity, never state; a series takes a state tone only when it means good or bad, never both kinds in one chart. Neighbors stay distinguishable for color-blind readers.

### Type

Line height applies to paragraphs only; everywhere else text has none (Axioms).

| Step | Size / paragraph line height | Use |
|---|---|---|
| `size-type-meta` | 12 / 1.4 | Labels, table headers, chips, metadata. The minimum |
| `size-type-small` | 13 / 1.45 | Supporting text; mono data beside body text |
| `size-type-body` | 14 / 1.45 | Compact body |
| `size-type-prose` | 16 / 1.55 | Roomy body; fields on touch |
| `size-type-title` | 18 / 1.3 | Dialog titles, key values, the utility wordmark |

- **Families.** `font-sans`: Segoe UI Variable Text, Segoe UI, system sans. `font-mono`: Cascadia Mono, Consolas, system mono. `font-brand`: Ubuntu, for the wordmark only.
- **Weights.** 400 and 600; 500 only in the wordmark. No sixth size.
- **Roles.** Screen and section titles: `size-type-body`, 600, with a real heading outline whose top heading is the screen title. Stat label: `size-type-meta`, muted, slight tracking. Key value: mono, `size-type-title`, 600, in its tone when it carries state. Group label in a side list: `size-type-meta`, 0.06em tracking.
- **Case and style.** Uppercase only in scripts that have case, and never for meaning. Avoid decorative italics.

### Space and shape

- **Space** is one unit, `size-space`, of 4px, used at multiples 1, 2, 3, 4, 6 and 8. Multiples 0.5 and 1.5 are allowed only inside a component, never between components. Blocks sit 16 apart, sections 24.
- **Padding.** Nothing inside a container with a visible edge or fill touches or runs tangent to that edge: text, icons, glyphs, a select's chevron, a close button's mark. Each sits at least 6 from the block edges and 8 from the inline edges, so nothing feels pressed against its frame. A chip and a control of fixed height center their content on the block axis instead, and keep the 8 inline. Two marks side by side inside one frame, such as a value and a chevron, keep 8 between them too. A platform-drawn part that ignores the padding (a native select arrow) is replaced by the system's own mark.
- **Radius.** `size-radius-ctl` 4 for controls; `size-radius-card` for containers (4 compact, 8 roomy); `size-radius-bubble` 12 for speech. Full rounding only for chips, dots, rail bars, scrollbar thumbs and tiny round buttons, never for buttons, fields or cards.
- **Edges.** A solid hairline by default. Dotted for a container with no fill of its own, and for leaders. Controls are not containers: they keep a solid outline. Dashed appears only on a chart's projected line and a ledger's separator.
- **Dots.** A dotted edge is round dots, 1.5 across, 4 apart, in `color-border-strong`, never the platform's square dotted border, so it never reads as dashed. On a frame the dots follow the corner radius. A leader is the same dots, centered on the middle of the text box of the label it extends, not resting on the baseline.
- **Quiet borders.** A secondary control's border sits close to its background and strengthens on hover or focus. A text control's outline is always clearly visible.

### Depth

- **A band** (header, footer, message field) takes whichever of `color-bg` or `color-surface` its content does not, has a hairline facing the content, and casts a hard shadow toward it.
- **Shadows** have no blur. `shadow-edge`: 2px offset down, from a top band. `shadow-edge-up`: 2px up, from a bottom band. `shadow-pop`: 3px, under a floating layer. Black at 10%, 10% and 16% in light; 60% in dark. A dark band on a light page, and a layer opened from it, keep the light percentages. Nothing else casts a shadow.
- **Layer order:** content, bands, floating layers, modal.

### Sizes

- **`size-control-h`, 28px:** the height of every button and control. A variant without a visible border keeps a transparent one.
- **`size-target-min`, 40px:** the minimum hit area on a coarse pointer. Buttons and links extend it invisibly; a text control grows to it, because its hit area is its box, and buttons in a row with it stretch to match. Icon buttons sit at least 12 apart on a coarse pointer, so their hit areas do not overlap.
- **`size-rail`, 3px:** the strip of one tone that marks state on an edge.
- **Icons:** 10 beside small data, 16 in controls, 20 for a primary glyph such as send.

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
| Faded | `opacity-faded`, 70%, with a word saying why. Stale values (not their status line or failure Notice), and rows left out of a what-if (except their switch) |

State is exposed to assistive technology, not only drawn.

### Motion and accents

- **Durations.** `duration-fast`, 120ms: response to touch and hover. `duration-enter`, 200ms, `ease-enter` (0.2, 0.7, 0.2, 1): an element entering, fading in over 6px from above. A StatusArea's message also changes by its named animation, in `duration-enter`. Nothing else moves, and nothing but a loop exceeds 200ms.
- **Pulse.** An 8px dot with a halo expanding from 55% of its color to nothing across 6px, while a live state is real: 2.4s live, 1.2s connecting, 0.9s reconnecting.
- **Wave.** A highlight crossing a value (`color-text-muted`, `color-text`, `color-text-muted`) or a border (`color-accent`), 2s, only while loading is real.
- **Spin.** A sending indicator turns while sending is real.
- **Glow.** A tight colored halo, opt-in, on a few key elements: a 1px ring at 50% plus a 2px blur spread 1px at 30%, so it hugs the edge and never fogs the surroundings. It names a tone (accent, success, warning, danger) or is absent, may breathe slowly (to a 1px ring at 70% and a 3px blur spread 2px at 40%, over 2.4s), and never replaces a border. No glow reaches further than 4px.
- **Hatch.** Thin diagonal lines in a shade of the color they cross, never a foreign color laid over it: lighter on light ground, darker on dark. On a work area: `color-bg` mixed 12% toward `color-text`, 8px apart. On an empty StatusArea, its lighter form: text color at 5%, 8px apart. On a meter fill: its tone mixed 32% toward `color-surface`, 4px apart, so a warning bar is striped in a paler amber in light mode and a deeper amber in dark.
- **Reduced motion.** Under the platform's preference, loops stop and everything else takes 1ms. Nothing depends on motion to be understood.

### Icons

Never a Unicode character as an icon: a drawn vector icon or none. They take the text color, use a 2px round stroke, sit 8 from a label (6 at small size), and share a center with their text. Decorative unless they stand alone; then they have a name from the catalog. Directional icons mirror in right-to-left; objects, logos, media controls and vertical arrows do not.

### Identity

Every tool carries the wordmark `hazylua://` plus its name, as a protocol starts an address: `hazy` and `://` in `color-brand-haze`, `lua` in the theme's `color-accent`, then the tool's proper name, as data, in `color-text`.

- Set in `font-brand`, weight 500, tracking -3% (`://` -2%), on a transparent background.
- It is text, never an image. It is never translated, mirrored, set in mono or split across lines.
- It is the link home: at the inline-start of a workbench header at `size-type-title`, followed by a divider and the screen title; or at `size-type-meta` above a centered title in a reading frame. A single-screen tool may let it be the whole title.
- Deep purple `#6D28D9` is only the fallback for `lua` outside an app, with no theme to follow.

### Layout and density

- **Density.** Compact: `size-type-body` body, 4px cards. Roomy: `size-type-prose` body, 8px cards. The rail follows the corner. Everything else is shared.
- **One window breakpoint at 1024 and one container cut at 512,** both scaling with the reader's text size. Prefer the container cut for anything that appears in containers of varying width.
- **Small:** a single column, critical information first, secondary behind disclosure, nothing silently removed. **Large:** use the space to compare, not to scale up a phone layout.
- **Horizontal scroll** never reaches the page; a table or tab row scrolls inside itself.
- **Scrollbar.** Every scrolling region uses the same one, the page included, and nothing styles its own. No arrows and no visible track: a fully rounded thumb 6 wide, centered in a 10 gutter, in `color-border-strong`, and `color-text-muted` under the pointer or while dragged. Where a platform allows only colors, it keeps its own thin bar in those colors. Touch platforms keep their overlay scrollbars, and forced colors keep the platform's.

### Language and direction

- **No text in code, assets or images,** including accessible names, placeholders, titles and alternative text. A catalog holds the text per language, addressed by identifier. A message has named placeholders; a translator can move marks for emphasis and data inside it.
- **Never build a sentence from fragments.** Plurals, gender and ordinals use the catalog's rules: CLDR categories, never an assumed two forms.
- **Format** dates, times, numbers, currency, units, lists and relative time with the platform's locale facilities, in the user's locale. A technical timestamp keeps one 24-hour shape in every locale.
- **The user picks the locale,** defaulting to the platform's. Declare language and direction. A change applies without losing entered data.
- **Layout is start and end, never left and right.** Mirror directional layout and progress. Isolate user content and mixed-direction text, which picks its own direction.
- **Leave room:** no fixed width on anything holding text, nothing essential truncated without a way to read it, line heights and fallbacks that cover other scripts.
- **Data is not translated.** Names, ids and enum values show as they are. Avoid idioms and untranslatable abbreviations.
- **Test set:** the source language, one right-to-left locale, a pseudo-locale with 40% longer text, a phone and a large screen, light and dark, no enhancements, forced colors.

## 5. Structure

- **Tokens hold roles, components read tokens, themes set values.** A token has one name.
- **Density and mode are scopes;** a region can change them and everything inside follows. So can a dark band: a header that stays dark in light mode, offered as a theme option.
- **One component, one element.** Larger pieces are composed from parts: a field holds a label and a control rather than taking them as settings. Parts declare their role, parents space their children, and the caller only places.
- **A variant is a set of values, not a new structure.** Variant and size are separate axes. A new look is a variant, never a local override.
- **State is declared on the element,** so the first render can show it and no running program is needed.
- **Going somewhere is a link; acting is a button.** All navigation passes through one seam.

## 6. Components

A component with a file in [components/](components) is defined there, in the shape [components.schema.json](components.schema.json) gives: its parts, every measurement and color in each variant, size, state and ground, its role and its keys. Its section here says what it is for and when to use it, and states no value the file holds. The check resolves every look in the file and measures its colors.

### Marks

- **Dot.** 8px, round, in a tone, always with a word or an accessible name. May pulse.
- **Spark.** 56x28, a 2px line and a 10% wash, no axis. Always beside the number it trends. Scaled to its own range, so never compared by height. Missing values break the line. Newest at the inline-end; it mirrors. Beside a Delta it is a trend, with one tone for both, set by which way is good: up, down or neither.

### Actions

**Button.** Defined in [components/button.json](components/button.json): its parts, every measurement and color in each variant, size, state and ground, its role and its keys. It acts on something, or, given a destination, goes there with the same look. It is sized to its label, which never wraps and is never cut; a narrow place uses a shorter message.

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

- **Field.** Label (`size-type-small`, 600) above the control; optional description (`size-type-small`, muted); error (`size-type-small`, `color-danger`). Label to control 6; label to description 2; description or error to control 6; fields 16 apart. A group has a legend (`size-type-body`, 600): 8 to what follows, 2 to its description. A placeholder never replaces a label. An error sits beside its control and clears when corrected, with no close button. A field that can fail keeps one empty line for it, so it appears without moving anything.
- **Text control** (single line, multi-line, select). `size-control-h` tall (multi-line grows), `color-border-strong`, `color-surface` fill, `size-radius-ctl`, 8px inline padding, `size-type-body`, placeholder in `color-text-muted`. On touch: `size-type-prose`, `size-target-min` tall. Mono for paths, keys and numbers. Sensitive values have a reveal button. A select draws its own chevron, 8 wide in `color-text-muted` (`color-text` on hover), 8 from its inline-end edge and 8 from its value, which truncates before it; under forced colors it falls back to the platform's arrow. A select keeps the platform's list on touch.
- **Slider.** 8px track outlined in `color-border-strong`, on `color-surface-2`; 16px square `color-accent` thumb with a 2px transparent ring that shows whatever lies beneath, the track cut away behind it (without script, where the thumb's position is unknown, the ring is `color-surface`); an optional 2px tick at the recommended value. On a coarse pointer: 24px thumb, 40px tall. The exact value sits beside it in mono.
- **Switch.** 28x16, square 10px knob, 2 from the edge. Off: `color-surface-2`, `color-border-strong`, muted knob. On: `color-accent` fill, `color-accent-contrast` knob. State is position and fill. It always has a name.
- **Upload.** The platform's file chooser filling a dotted box, padding 12. Solid `color-accent` on hover and focus; solid `color-success` with a 12% tint once loaded, with the file's name and size in mono. Dropping a file works at the baseline.
- **Segmented.** An exclusive choice among a few: `size-control-h` tall, a `color-surface-2` well with a hairline and 2px inset; options with 12px padding. Selected: raised on `color-surface` with a hairline ring and full text; others muted. Changes at once, with no animation. Its options are either form choices or links, each with its own address. Language names are written in their own language.

### Status

- **Chip.** Pill, 20 tall, 8px padding, `size-type-meta`, 600, label centered on both axes, tone tint, never wraps. Mono for technical labels. On a tinted row it sits on `color-surface`.
- **Counter.** A count against a limit, "188 / 250", in a mono chip. Past the limit it says by how much, in words.
- **Delta.** A 10px triangle, a sign and a mono value at 600, on one center. Direction is carried by icon, sign and a hidden word; tone says good or bad, defaulting to up is good. Flat is neutral.
- **Notice.** A message in a tone: 1px `color-border`, `size-radius-card`, a `size-rail`, a 12% tint, `size-type-small` in `color-text`, padding 12 by 8. The rail follows the corner: an inline-start border on a 4px corner; on an 8px corner a rounded inset bar 12 from the edge, its block inset equal to the padding, with 32 of start padding, because a side border on a large radius becomes a crescent. Announced politely. In conversation it starts with a keyword at 600 and ends with a fact.
  - **As a failure:** the danger tone, full `color-danger` border, announced at once. Optional title (`size-type-body`, 600, `color-danger`), a message in clear language, technical detail on its own mono line, always a close button, and "Try again" when there is a path. On a screen it sits on a Veil over the affected region, or in a place reserved for it. In a stream it is the next item under the affected message. A new failure makes a new message.
- **StatusArea.** A small notice board with its own address, usually empty, holding at most one message. A message stays until another replaces it or it is wiped, by whoever sent it or by the reader's close button. There is no queue, no history and no timer, so a later message erases an earlier one: what the reader must not miss is a Notice, and a failure stays where it happened.
  - **Empty:** the lighter hatch inside a `color-border` hairline, `size-radius-ctl`, the same frame a work area has: a place visibly reserved for something, with no text. It looks the same whether or not a message has ever been there.
  - **Message:** one piece, opaque over the hatch, the full size of the place. 1px `color-border`, a `size-rail` at the inline-start, a 12% tint over `color-surface`, padding 12 by 6, and `size-type-small` paragraph text in `color-text` that starts with a keyword at 600 in its tone. Then the time it arrived, mono at `size-type-meta`, and an icon close button on the edge. Space for the button is kept whether or not it shows.
  - **Room:** the place is one line tall from a container width of 512, two below that, and never changes. A longer message scrolls inside itself and can take focus; it is never cut and never grows the place.
  - **Arrival:** `wipe` by default: the whole message, button included, sweeps over the old one or over the hatch from the reading start, and mirrors by direction. Wiping it away sweeps the same way and reveals the hatch. An area or a message can choose `roll` (the old message leaves upward as the new one comes in from below), `fade` (the entrance above), `words` (words appear in reading order) or `cut` (at once). Nothing inside a message moves or changes while it does. Words stay whole, so joined scripts keep their shapes. A new message interrupts one still arriving. Under reduced motion every arrival is a cut.
  - **Place:** a footer or a title band. In a header on a small screen it takes a row of its own.
  - **Baseline:** the first message is in the first render, and the close button is a form or is absent. A message is announced politely, once. Closing moves focus to the area.

### Data

- **Stat.** One figure in a bordered `color-surface` tile, `size-radius-card`, padding 12 by 8: label, value, optional mono unit (`size-type-small`, muted), optional Delta, optional content below. Two columns when small, four when large. **Empty:** it keeps its place, with the word "None" in the sans face at 400, muted, never a dash, plus the next step as a link where there is one. On a panel, tiles sit in a `color-bg` well with 12 padding.
- **Meter.** 8 tall: an inset track of `color-surface-2` with a hairline, a fill in its tone hatched with a shade of that tone, a 2px cap at `color-accent-contrast` 70% on the leading edge, optional ticks at 75% and 90%, optional glow. Load tone: warning from 75%, danger from 90%; under that accent, or success where low means healthy. Optional caption row: caption muted at the start, number mono at the end, in the tone for warning and danger. In a table cell: a bare 64px bar with the number beside it. Assistive technology reads the number.
- **Table.** Hairline frame on `color-surface`, `size-radius-card`. Header `color-surface-2`, `size-type-meta`, 600, muted. Cells 12 by 8, or 8 by 6 in the tight option, with hairlines between rows. Text at the start. Numbers and their headers at the end, numbers mono and never wrapping. Cell values are isolated so columns stay under their headers in right-to-left. A total row is 600, muted, with a top hairline. It keeps its main column readable. Truncate only secondary text.
  - **Sort:** the header is a link, the state is exposed, a 10px arrow shows it, and a `size-type-small` caption says the order in words. Text sorts by locale.
  - **Live:** a table whose values change while it is on screen fixes its column widths, so a value never moves a column. A feed that rolls keeps a set number of rows from the start, and values change in place.
  - **Groups:** a `color-surface-2` row with the name (600), a count chip and a rollup chip at the end, so the table can be read closed. Rendered open; collapses at the baseline; sorted within each group.
- **Chart.** For change over time; one number is a Stat, and a few values are a table with Meters. One value axis, never two. The axis keeps zero, except a line about change; an area always does. Ticks are clean steps. The plot is 160 tall, and a chart never gets its own scrollbar.
  - **Marks:** 2px lines with round joins; a 10% wash only under a single series; an 8px end dot with a 2px `color-surface` ring; 1px solid `color-border` gridlines. A dashed line is a projection, and it starts from the last measured value. A gap in data breaks the line.
  - **Color:** a series number stays with its entity whatever the filter. Past six, fold into "Other" or split into small charts. Forms where any two marks can touch carry three.
  - **Text:** text tokens only; a short line or dot beside it carries identity. Axis and dates are mono at `size-type-meta`. Label ends and extremes, never every point; if end labels would overlap, drop them all.
  - **Parts:** a legend above the plot for two or more series, where a dashed series has a dashed key. A caption saying what a point means and when it was taken. A table twin one click away, also at the baseline.
  - **Tooltip:** only as an enhancement, and only a copy of what the table holds: a 1px crosshair snapping to the nearest position, one tooltip listing every series, value strong and name muted. The same from the keyboard, with arrow keys moving visually in either direction.
  - **Direction:** marks mirror; text never does.
- **Ledger.** Label and value joined by a dotted leader, centered on the label's text box: label muted in the sans face at the start, value mono, 600, at the end, total row 600, `size-type-small`. **Ledger card:** `size-radius-card`, dotted `color-border-strong`, no fill, a `size-rail` of one tone across the top, padding 12; heading `size-type-prose`, 600; a `size-type-small` muted sentence; a dashed separator; the ledger; an optional secondary button. Recurring information appears once as a card, then only as a running total.
- **Output.** Generated text to take away: mono, `size-type-small`, dotted, padding 12 by 8, selected whole with one click. It does not wrap, because a line broken at a hyphen misreads; it scrolls inside itself and can take focus.

### Containers

- **Panel.** 1px `color-border`, `size-radius-card`, `color-surface`. A title band of `color-surface-2`, at least 36 tall, with its title and actions on one line, and a hairline below. Body padding 12, or none for a table. A title truncates to one line. Optional: a `size-rail` and chip for state, a wave on its border while loading, a glow. A card arriving in a stream enters at `duration-enter`.
- **Floating layer.** `color-surface`, 1px `color-border`, `size-radius-card`, `shadow-pop`. Opens at the baseline where the platform allows; otherwise it is its own page.
  - **Dialog** blocks for a decision: at most 520 wide, padding 24, a `size-type-title` title with a close button, actions at the inline-end (secondary, then primary), `color-scrim` behind. A long body scrolls; title and actions stay.
  - **Popover** holds a short explanation: `size-type-small`, `color-border-strong`, padding 12 by 8, about 36 characters wide, 4 from its button or centered. Its button is a 16px circle in `color-border-strong` with a muted 10px glyph, `color-text` on hover, and a 24px hit area. It works on touch, where hover does not.
  - **Drawer** is read beside the page: at the inline-end edge, 400 wide or full width, `color-scrim` behind.
  - Esc and a click outside close a popover or drawer, and focus returns.
- **Veil.** Covers a region whose content is about to change or cannot be trusted, so the change happens out of sight and nothing around it moves. A layer exactly the region's size, `color-bg` at 60% with no blur, appearing at once. What is under it stays faintly visible and cannot be reached. It carries a word for what is happening, waving, on a `color-surface` label with a hairline, or a Notice, opaque with `shadow-pop`. Either sits at the block-start of the region and stays in view while it scrolls. Only the affected region is covered. It goes when the change is done, and the new content is simply there.
- **Work area.** Where a function needs an enhancement: a hairline frame on `color-bg`, hatched with a shade of `color-bg`, and, centered on `color-surface`, a localized message saying so. It is information, not an error: no close button, never a toast. When the function runs, hatch and padding go and it fills the area.

### Navigation

- **Tabs.** The views of a tool, as links with their own addresses, in the header's second row. 12px padding. Current: 600, full text, a 2px `color-accent` underline. Hover: a `color-border-strong` underline.
- **Side item.** Full width in a list, padding 8 at the start, 12 at the end, 6 on the block axis: name 600, metadata `size-type-meta` muted, a transparent `size-rail` at the start. Hover: `color-surface-2`. Selected: `color-surface-2` and an `color-accent` rail, with no change in size.

### Conversation

- **Message.** *User:* a bubble at the inline-end, `size-radius-bubble`, `color-surface-2`, padding 12 by 8, at most 80% of the column, `size-type-prose`. *Assistant:* no bubble, fills the column, `size-type-prose`, emphasis at 600. Each takes its direction from its content. Hierarchy comes from alignment and background, not avatars or colors. *Meta:* `size-type-meta`, muted, centered between two hairlines, saying something about the conversation; technical values mono. Messages sit 16 apart, attached pieces 12. New messages are announced politely. *Running total:* a centered tag, `size-radius-ctl`, `color-surface-2`, padding 8 by 6, `size-type-small`, muted, icon and text; updates in place without animating.
- **Composer.** A band with one `size-radius-card` field, `color-border-strong`, `color-surface` fill, `size-type-prose`, padding 12. The send button is the field's end cap: full height, 48 wide, one divider, shared corners, `color-accent` fill, 20px `color-accent-contrast` arrow. Empty or sending, it drops to `color-surface-2` with a muted icon rather than fading. It sends at the baseline and is never disabled in the first render. While sending: an indicator, a changed name, no duplicates, and the text stays until sending succeeds. A one-sentence footnote below, `size-type-meta`, centered, muted.

## 7. Patterns

- **Workbench frame.** Content on `color-bg`, 12 padding when small, 24 when large, scrolling alone. Header and footer padding 16 by 8. Header: wordmark, an optional version chip, a divider (1 by 16, `color-border-strong`), the screen title; actions at the end; tabs below. Footer: `size-type-meta`, muted, status. Optional 240 sidebar at the start, a drawer below 1024.
- **Reading frame.** Content on `color-surface`, one 16 side gutter throughout. Header 56 tall: menu, centered title (`size-type-title`, 600) under the `size-type-meta` wordmark, a mono locale or context chip, a new-item button. From 1024: a centered frame up to 1040, with a 280 aside repeating the facts the stream tells on a phone. The reading column keeps its measure. Preferences stay reachable on a phone through the menu.
- **Request states.** Model initial, loading, success, empty and failed. Feedback sits beside the action or region. Background updates are discreet and keep content usable. Only the waiting region is blocked. A region that will change size when its data arrives holds that size while loading, or changes under a Veil. Empty says what is missing and what to do, and looks different from a failure. A failure keeps what the user entered. In conversation: "Replying…" in place of the next message, with Stop when cancellable; history loads as `color-surface-2` blocks shaped like messages, without a shimmer; an empty conversation has one guiding sentence and at most three suggestions.
- **Live data.** A dot and a word for the connection, centered on one line; the word waves while connecting. On loss: last values stay faded, the word changes, and a failure Notice on a Veil gives the endpoint in mono with retry and close. Never blank the screen. A mismatched data version goes in a StatusArea, and is not a failure. Pausing a view does not pause the feed.
- **Polled data.** A status line names the source in mono and its age, which keeps counting. On a failed refresh, the line says so in `color-warning`, content fades, and a failure Notice on a Veil offers a retry. A retry shows the Veil with a word until it ends. Closing the Notice does not clear the stale state; only a good refresh does.
- **Preferences.** Theme, mode and language are ordinary form choices, stored where the first render can read them, so they apply with no flash. Enhanced, they apply at once. The theme choice appears only with two or more palettes. A pseudo-locale is never offered to users.
- **Inner navigation.** A detail layer covers the content while the main view stays live beneath it. It wipes from the inline-start edge within 200ms and reverses to leave. Back, history and Esc close it, and focus returns to what opened it.
- **Narrow screens.** Secondary columns hide first, under 512 of the table's own width. Shorter labels are separate catalog messages, never cut words. A name drops a prefix its group row already shows.
- **Verdict table.** Each row carries one verdict, computed once. A 12% tint in its tone, a Dot, a Chip with the word and a Delta for the distance from the threshold all take that tone. Everything else on the row stays neutral, including any trend. A row with no verdict to act on has no tint. On a narrow table the word moves beside the name.
- **Threshold.** A Slider in a Field. Beside it: the exact value (mono, `size-type-title`, 600); a "Recommended" chip, or a button naming and returning to the recommended value; the outcome as a chip. Results update as it moves when enhanced, and on an explicit apply otherwise.
- **Trust figures.** An estimate carries a tilde, is read aloud as "about", and has words around it saying it is directional; it never shows more digits than it has, and it is never rounded to look measured or presented as a total. Data health is a Stat of its own: what share of inputs meets the bar, or how much rests on one input, with one line in counts and the reason in a Popover. Past its limit it takes a tone.
- **Ranges and filters.** One row above everything they scope, using Segmented with links. Durations come from the locale's formatter, in mono.
- **What-if.** Stats for today, with this plan, saving and change, updated with each toggle, over a table with a Switch per row and a Chip on suggested rows.
- **Release notes.** A version chip beside the wordmark, only in tools people return to, opens a Drawer. Each release shows a mono version and date, then one line starting "Focus:". Notes are data, marked with the language they were written in.
