# Doctrines: utility apps

Each rule carries its reason. Values come from [tokens.css](../tokens.css). Every rule here holds in every locale and in both text directions: edges are *start* and *end*, never *left* and *right*.

## Structure

- **Bands.** Header and a status footer (12px, `--text-muted`) on `--surface` with a 1px border facing the content; the content on `--bg`, with its own scroll. Both bands cast a hard edge shadow toward the content and sit above it (`relative z-10`): the header `shadow-edge` downward, the footer `--edge-shadow-up` upward. At its inline-start side it carries the wordmark `hazylua://<tool>` (18px, the link home) and, after a divider, the screen title as the page heading ([brand](../brand/README.md)). *Why:* the bands must read as layers over the content, never blend into it; the surface step, the border and the crisp edge together do that, and a blurred shadow would not.
- **Spacing.** Scale 4/8/12/16/24. Header `px-3 py-2` to `px-4 py-3`; content `p-3` on small windows and `p-6` on large ones; `gap-4` between blocks, `gap-6` between section blocks.
- **Sidebar.** A fixed 240px column on the inline-start side with a list of items (see List). Below ~768px it becomes a drawer opened by a header button; no sidebar action disappears.

## Typography

- Body 14px (`text-body`). Screen title 14px (`text-body`, 600, `Heading level={1}`), after the 18px wordmark; the wordmark carries the header's size, the title its weight. Panel and card titles 14px (`text-body`, 600, `Subheading`). Dialog titles 18px (`text-title`, 600). Metadata 12px (`text-meta`).
- Table and section headers: 12px, 600, `--text-muted`. For a group label in the sidebar, 12px with `tracking-[0.06em]`. Use uppercase only for scripts that have case, and never rely on it for meaning.
- **Technical text is always mono** (`font-mono`, `tabular-nums`, `dir="ltr"`): numbers and quantities, ids, hosts, paths, URLs, versions, hashes, timestamps, tickers, log lines, locale and theme codes. Use `Mono`, `mono` columns in `Table`, `mono` on `Chip` and `<m>` in catalog messages. Numeric columns align to the inline-end side. Prose, names and labels are never mono. *Why:* it makes values scannable and comparable, and keeps digits and identifiers from reordering inside a right-to-left sentence.
- Avoid a sixth size. If one seems needed, the hierarchy is asking for weight or space, not size.

## Buttons

`Button` takes two separate props: `variant` (what it is) and `size` (`sm` or `md`, the default).

| `variant` | Look | Use |
|---|---|---|
| `primary` | `--accent` background, `--accent-contrast` text, 600 | One main action per region |
| `secondary` (default) | `--border` border, `--surface-2` background (close in contrast); hover: `--border-strong` border | Other actions |
| `danger` | `--danger` background, `--surface` text, 600 | Destructive action; ask for confirmation first |
| `ghost` | transparent border and background; hover `--surface-2` | Quiet actions in toolbars and headers |
| `link` | `--accent` text, **always underlined**, also on hover | Light actions that look like links |
| `icon` | square, transparent border, hover `--surface-2`; an accessible name from the catalog | Close, reveal, open |

- **One height.** Every variant has a border, transparent where it is not visible, so all of them are `--control-h` (28px) tall and line up side by side. `size="sm"` (a row action in a table) narrows the padding and sets 12px text, and is still never under 28px.
- **Colors are variables.** Each variant only sets a map of CSS variables (background, text, border, hover) that one shared class string reads, as in Catalyst; a new variant is a new map, not a new structure. Hover is written `enabled:hover:` (the shared `control` base), so a disabled button does not react.
- **`href` makes it a link.** Given `href`, `Button` renders `Link` (an `<a>`) with the same classes; without it, a `<button type="button">`. Navigation is a link; an action is a button.
- Padding is light (`px-3`, never more) and the radius is `--radius-ctl` (4px). Buttons are never pills.
- Disabled: 55% opacity, default cursor. While sending, the button that fired the action is disabled and its label changes ("Saving…").
- **Touch target.** With a fine pointer, 28px height is the minimum for row controls. With a coarse pointer every button, link-like control and side-list item offers 40×40px through `TouchTarget`, an invisible hit area centered on the control (`max(100%, 2.5rem)`, only under `pointer-coarse:`), so the visible control keeps its compact size.
- **Labels size to their content.** Never a fixed width; a translated label can be 40% longer or wrap. An icon button has an accessible name from the catalog.
- A button that points somewhere (back, next) mirrors its arrow in right-to-left locales.

## Theme, mode and language

- Three segmented pickers (`Segmented`): **Theme** (one option per theme in [README.md](../README.md)), **Mode** (System, Light, Dark) and **Language**. They live in settings or in the header, near the end of the action bar; they do not compete with the main action.
- Real radios with visible labels; the selected option gets `--surface` and a 1px ring, the others `--text-muted`. The change is immediate and does not animate.
- Option labels come from the catalog, except languages, which are written in their own language so a user can always find theirs. The pickers are a form (`Preferences`, with an apply button for when script is off) that stores the choice in a cookie the server reads, so it applies on first paint with no flash of the wrong theme; with script the change applies instantly. A language change applies without reload and without losing entered data.

## Chips and state

- Pill, a fixed 20px box, 12px, 600, `px-2`, the label centered on both axes (`inline-flex items-center justify-center leading-none`, plus `text-box: trim-both cap alphabetic` where supported). Technical labels (versions, log levels, codes) add `mono`. In `neutral` the accent is ink, so the `accent` tone barely differs from `neutral` by color: the chip's text and its context (progress bar, position) carry the state. Tones are the closed set `TONES`: `neutral` (`bg-surface-2 text-muted`), `accent`, `success`, `warning`, `danger` (color at 12% + text in the color). There is no `active` tone.
- Task state vocabulary: *waiting* (`neutral`), *active* (`accent`), *done* (`success`), *problem* (`danger`). The words are catalog text; the tone names stay the five above. When progress is real, show an 8px bar (`Meter`); without measurable progress, only the chip.
- Load and capacity values get their tone from `loadTone(ratio)`, so every screen draws the same thresholds.
- Connection: an 8px dot with a soft pulsing halo plus text (`live`, `connecting`, `reconnecting`), the dot and the word centered on one line. The pulse is paced by the state (2.4s live, 1.2s connecting with a waving word, 0.9s reconnecting). Never only the dot.
- Stale data (reconnecting): keep the numbers on screen at `--opacity-stale` (70%) with the state label visible. At that level main text is still 5.6:1, but secondary text drops to about 2.9:1, so the state label, not the faded text, carries the information. At 50% (dd2-companion's current value) main text drops to 3.1:1. *Why:* seeing the last values is useful, but they must not look current.

## Notices and errors

- **Notice** (`Notice`): a 1px border, `--radius-ctl`, a `--rail` (3px) inline-start strip in the tone's color, `--surface` background, `role="status"`. It takes any of the five tones. For a card's state (live, ended) the same strip goes on the card's edge.
- **Error** (`ErrorBlock`): `--danger` border with a `--rail-strong` (4px) inline-start strip, title in `--danger` (a heading at the `level` the caller gives), message in clear language, technical details in a `Mono` line, `role="alert"`. It has a close button (`variant="icon"`, with an accessible name and a `TouchTarget`) and, when there is a path, "Try again". Persistent; no toast, no auto-dismiss.
- Closing only dismisses the message. Typed data and the previous result stay. A new failure creates a new message.
- A field error sits next to its field: `ErrorMessage` inside the same `Field`, with `aria-invalid` on the control, which turns its border `--danger` (see Forms). It also clears when the field is corrected; it is not an operation error.
- Failure to load ≠ empty. Empty is `--text-muted` text that says what is missing and what the user can do.
- Error text comes from the catalog with named placeholders for the details (a path, a count). Never concatenate a translated sentence with raw technical text; show the technical detail in its own mono line, `dir="ltr"`.

## Tables

- `border border-border rounded-ctl bg-surface`, header `bg-surface-2` 12px/600 `--text-muted` with `scope="col"` on every header cell, cells `px-3 py-1.5` (compact: `px-2 py-1`), 1px border between rows, no border on the last row.
- Text columns align to `text-start`; numeric columns to `text-end` in mono with `tabular-nums`; columns of technical text (ids, hosts, hashes) are `mono` and left-to-right. A cell that mixes a bar and its number (`Meter` plus a percentage) is `mono` too: the number is the data and the bar a hint. A total footer: 600, `--text-muted`, top border. Numbers, compact numbers, dates and times are formatted with the user's locale; sorting text uses `Intl.Collator`.
- Horizontal scroll stays inside the table container (`overflow-x-auto`), with a `min-width` that preserves the main column. On narrow screens, hide secondary columns first with a container query (`@container`), and let the detailed view scroll sideways without hiding anything.
- Cell values are wrapped in `bdi` (isolated, their own direction) instead of setting `dir` on the `td`: a `dir` on the cell would move its alignment away from its header in a right-to-left locale. Names that come from data (players, files, hosts) are isolated the same way, so mixed-direction names do not scramble the row.
- Truncation (`truncate`) is only for secondary text, and the full text is reachable (title, expansion or detail).

## Side list

- Item (`NavItem`): a full-width button, `ps-[9px] pe-3 py-1.5` with a `--rail` (3px) inline-start strip that is transparent by default, name 600 and metadata 12px `--text-muted`. Hover: `--surface-2`. Selected (`aria-current`, styled with `aria-[current]:`): `--surface-2` and the strip turns `--accent`, without changing the item's size. On a coarse pointer it is at least 40px tall.

## Dialogs

- Native `<dialog>`. `w-[min(520px,calc(100vw-32px))]`, `p-6`, `border border-border rounded-ctl bg-surface`, `--scrim` backdrop. Header with an 18px title and a close button (`variant="icon"`). Actions in the footer, on the inline-end side: secondary, then primary. In right-to-left locales the whole footer mirrors, so the primary action stays last in reading order.
- For a dialog that floats over content (menu, popover), add `shadow-pop`.
- Long dialogs scroll in the body; the header and actions stay visible.

## Forms

- **Build fields from the field family** in [../common/examples.jsx](../common/examples.jsx), never from loose markup: `Field` holds a `Label`, an optional `Description`, one control (`Input`, `Select` or `Textarea`) and an optional `ErrorMessage`; `Fieldset` with a `Legend` groups related fields. Each part sets its `data-slot` (`label`, `description`, `control`, `error`, `legend`, `icon`), the parent spaces them (the `[data-slot]` rules in [tokens.css](../tokens.css)), and no part carries a margin. The label names its control (`htmlFor`/`id`) and the description and error are tied to it with `aria-describedby`.
- Label 600 above the control. Control: `px-3 py-2`, `border border-border-strong`, `rounded-ctl`, `bg-bg`, the one focus ring; mono for paths, keys and numbers. Description 13px `--text-muted`. Error text in `--danger`; with `aria-invalid` on the control its border turns `--danger`.
- `--border` is only for separating; controls use `--border-strong` (3:1).
- Sensitive values have a reveal button (`variant="icon"`), never the browser's.
- A field that holds user text uses `dir="auto"`; a field for a path, key, URL or number is `dir="ltr"` even in a right-to-left locale, and aligns to the inline-start side.
- Do not build sentences from fields ("Delete [n] items"): the catalog message takes the number as a placeholder so each language orders it correctly.
- Placeholders are not labels: a placeholder never replaces a visible label.

## Layers and inner navigation

- A detail screen covers the content area (`absolute inset-0`) while the main view stays mounted and live underneath. It enters with a wipe from the inline-start edge (≤200ms) and leaves with the same wipe reversed. In right-to-left locales the wipe starts from the right edge: write the clip with logical values or flip it under `rtl:`, because `clip-path: inset(0 100% 0 0)` is physical. Back closes it, and so do the browser history and Esc; focus returns to the button that opened it.
- Under reduced motion the animation drops to 1ms, not zero, because the exit waits for the animation to end.

## Responsiveness

- Small windows: a single column, critical information first, secondary in expandable details. Large windows: use the space to compare (grids of `repeat(auto-fill,minmax(260px,1fr))` for history, sidebar + content).
- Prefer container queries (`@container`) to media queries when the component appears in containers of varying width.
- No horizontal page scroll; only in tables, inside the container.

## Meters, deltas and text

- **Meter:** an 8px inset track, a fill with its own fine diagonal hatching (`--hatch`, a pattern of its own, not the work area's), a bright cap on the leading edge (`--meter-cap`), optional tick marks at thresholds (75%, 90%) and an optional glow (a tone, through `data-glow`). It names its value for assistive technology with `aria-valuetext`. With `caption` and `display` it draws its own label row: the caption muted at the start, the number in mono at the end, in the tone color for warning and danger. In a table cell it is the bare bar with the number beside it.
- **Delta:** an SVG triangle (never a Unicode one) centered with the sign and the value; the icon, the sign and a screen-reader label carry direction, the tone says good or bad.
- **Hierarchy:** stat labels are 12px muted with slight tracking, values are the heaviest element in their tile and take the tone color when they carry state; ledgers and key-value lists use dotted leaders; panel and card titles are 600 over muted metadata.
- **Loading and flair options:** `loading` on a Button or Panel waves the border, `loading` on a Stat waves the value, and `glow` adds the optional halo to a Stat, Chip, Button, Panel or Meter. `glow` is a tone name (`glow="accent"`) or absent, never `true`.

## Data and decisions

[STYLES.md](../../STYLES.md) holds the principles; these are the values. Everything here works with scripting disabled ([decisions.html](decisions.html) has no script at all) unless it says otherwise. These rules apply when a screen shows the piece they name.

### Verdicts in a table

- **One tone per row.** `rowProps` sets `data-tone` on the row: a 12% tint of that tone. The `Dot` before the name (8px), the `Chip` with the word and the `Delta` that shows the distance from the threshold all take the same value, so they cannot disagree. Compute it once and pass it on. *Why:* a green row with a red difference tells the reader two things at once.
- Other values on that row stay neutral: a `Trend` there takes `good="none"`.
- A row with no verdict to act on is `neutral` and carries no `data-tone`. A chip on a tinted row sits on `--surface`, because a tint on a tint drops under 4.5:1; `Chip` does this by itself.
- **The word never goes away.** On a narrow table the action column is `secondary` and hides, and the same `Chip` shows beside the name instead (`@lg:hidden`). *Why:* the tint and the dot alone would be color alone.

### Threshold

- A `Slider` in a `Field`, with `marker` at the recommended value: a 2px tick taller than the 8px track. Beside it, in this order: an `output` with the exact value (mono, 18px, 600); a `Recommended` chip when the value is the recommended one, or otherwise a button that returns to it; the outcome as a chip. Name the recommended value in the button (`Use recommended 55%`). Results update as the slider moves.
- It is a GET form: without script the button submits, and an `Apply` button (`useEnhanced`) shows until script runs.

### Honest numbers

- `Estimate`: mono, with a tilde, read aloud as "about". Pair an estimated figure with a label or `Notice` that says so ("Estimates are directional, not exact"). Round it to what it is worth.
- A forecast in a chart is `dashed`, and starts from the last measured value so the two lines meet.
- **Data health** is a `Stat` of its own: what share of inputs meets the bar, how much rests on one input. Under the value, one mono line says it in counts ("7 of 8 pools have 14 days of metrics"). `Help` puts the reason one click away: a 16px round button, a native `popover`, so it works on touch and from the keyboard and is not clipped by its panel. Beside the button where the browser can anchor it, centered where it cannot. The hit area is 24px, 40px on a coarse pointer.
- A health figure past its limit takes a tone (`warning`), as a load figure does.

### Freshness

- `Freshness` goes in the status footer: `Data from metrics.internal, 6 minutes ago`. The source is mono; the age comes from `format.ago` and keeps counting with no new data, so re-render on a timer.
- On a failed refresh: the footer says so in `--warning`, the content stays at `--opacity-stale`, and an `ErrorBlock` offers a retry and closes. Closing it does not clear the stale state; only a good refresh does. For data pushed over a socket, see Live data.

### Empty figures

- `Stat empty`: `value` is the word (`value.none`), in the sans face at normal weight in `--text-muted`, never a dash; `children` is the next step, as a link when there is a place to go.

### Sparklines

- `Spark`: 56x28, a 2px line, a 10% wash, no dot, no axis. Decorative (`aria-hidden`), always beside the value. Scaled to its own range, so it shows shape, not size: never compare two by height.
- `Trend` is a `Spark` with its signed change in one tone. `good` is `up` (default), `down` (cost, latency, errors) or `none`. Missing values are `null`, and the line starts where the data does.
- Newest at the inline-end edge: it mirrors in right-to-left.

### Charts

- **Is it a chart?** One number is a `Stat`. A comparison of a few values is a table with `Meter` cells. Use `Chart` for change over time. Bars, areas and scatter have no reference component yet: follow these rules and the marks below when you add one.
- **Marks.** Lines 2px with round joins. An area wash at 10%, only under a single series. The end of each line has an 8px dot with a 2px ring in `--surface`. Gridlines are 1px solid `--border`, never dashed; a dashed line means a projection. No border around a mark.
- **Colors.** `color` on a series is a number from 1 to 6 (`--series-1` to `--series-6`), assigned to the entity and kept when a filter removes others; the order is fixed because neighbors are validated against each other. A state tone (`success`, `warning`, `danger`) only when the series itself means good or bad, and never both kinds in one chart. Past six, fold the tail into "Other" or split into small charts. Scatter-like forms, where any two marks can touch, carry three.
- **Text.** Values, labels and legends use text tokens, never the series color; the short line or dot beside them carries the identity. Axis values, dates and end labels are mono, at 12px. Mark at most the ends and the extremes, never every point. An end label shows only when it fits: if two would overlap they all go, and the legend and the tooltip carry them.
- **One value axis**, with clean ticks (`niceTicks`). Two measures of different scale are two charts. `zero` keeps zero on the axis; turn it off for a line about change, never for an area.
- **Legend.** For two or more series, above the plot (`SeriesKey`); a single series needs none, because the title names it. A dashed series has a dashed key.
- **Caption.** What a point means and when it was taken: "Daily snapshot at 03:00 UTC".
- **Table twin.** A native `details` under the chart ("Show the numbers"), with one row per position. *Why:* it is what a screen reader and a phone get, and it is the proof that the tooltip hides nothing.
- **Tooltip.** Script only, and only ever a copy of what the table holds. A 1px crosshair snaps to the nearest position; one tooltip lists every series at that position, the value strong and the name muted. Same on focus, with arrow keys, Home, End and Esc. In a right-to-left locale the arrow keys still move visually.
- **Size.** The plot is 160px tall, and the container includes the axis: a chart never gets a scrollbar of its own.
- **Without script** a chart drawn by the server is complete, so it needs no `work-area`. A chart from a script library does.

### Ranges and filters

- `SegmentedLinks` looks like `Segmented` and is made of links, one per value, in `aria-current`. Durations come from `format.unit` in mono: `7d`, not a hand-written abbreviation. It sits in one row above everything it scopes, and every figure and chart below re-renders against the same range.

### Sorting and grouping

- `Table` with `sort` and a `sortHref` on a column: the header is a link, `aria-sort` states the order, and a 10px arrow shows it. `caption` says it in words, from `sort.ascending` or `sort.descending`. The server sorts; `onSort` lets script sort in place.
- `groups` makes one `tbody` per group: a `--surface-2` row with the name (600), a count chip and a rollup chip at the inline-end ("2 to retire"), so the table can be read closed. It collapses through a real checkbox (`.table-group`), rendered open. Sort within each group.

### What-if

- A row of `Stat`s: today, with this plan, saving, change. Then a table with a `Switch` per row and a chip on the rows the tool suggests. `data-dimmed` puts a row left out at `--opacity-stale`, except its switch. *Why:* a lighter value fails contrast on the rows someone may want to read before turning them on.
- `Switch` is a native `checkbox` with `role="switch"`, 28x16, 3px corners and a square knob, never a pill. It needs an `aria-label` from the catalog. Without script a form button applies it.

### Limits

- `Counter`: `188 / 250` in a mono chip, toned by `loadTone` with a neutral base, so it warns from 75% and is critical from 90%. Over the limit it adds the amount in words ("3 over the limit").

### Output and upload

- `Output`: mono, left-to-right, dotted (it has no fill of its own), and selected as a whole with one click. `CopyButton` sits in the panel header: its own label says "Copied" for 2 seconds or "Copy failed. Select the text instead." until the next try. No toast. It does not render without script.
- `Upload`: a native file input filling a dotted box, solid `--accent` on hover and focus, solid `--success` with a 12% tint once `loaded`, with the file name and size in mono below. Dropping a file on the input works natively. Build it in a `Field`.

### Tabs and release notes

- `Tabs` with `Tab` go in `AppShell`'s `tabs` slot: a second row of the header. The current one has `aria-current="page"`, 600 and a 2px `--accent` underline; hover a `--border-strong` underline. They are links with their own address, and they scroll sideways inside their row.
- `VersionChip` sits in `AppShell`'s `badge` slot, only in tools people return to. It opens a `Drawer`: a native `popover`, 400px wide at the inline-end edge, with `--scrim` behind and `shadow-pop`; Esc and a click outside close it. A `Release` is a mono version and date, then one line that starts with "Focus:". Notes are data in the language they were written in, so they carry `lang`.

### Narrow screens

- A column marked `secondary` hides below 32rem of the table's own width; `short` is its shorter header there. `Compact` does the same for any text, including a name that drops the prefix its group row already shows. `AppShell`'s header is also a size container, so a `Tab` can use it.
- Short forms are separate catalog keys (`rightsize.col.idle`, `rightsize.col.idle.short`). *Why:* cutting a word does not translate. Test the short forms in the pseudo-locale, since they are the ones with no room.

### Dark band

- `AppShell band="dark"` (`data-band="dark"`) keeps the header dark in light mode. The theme's `[data-band]` block repeats its dark values, and `check.mjs` verifies they match, so everything inside (wordmark, tabs, pickers, focus ring) is correct with no other code. A theme option, off by default.

## Without script

- **HTML first.** Header, status footer, tables, filters (a GET form), disclosure (`details`) and the theme, mode and language pickers (forms that set a cookie) work with scripting disabled. The page is server-rendered or pre-rendered in the user's locale, with `lang`, `dir`, `data-theme` and `data-mode` already in the markup. See [html-first.html](html-first.html).
- **A function that needs script** (a live view, a chart from a script library) lives in a `work-area` container: a 1px bordered area with a hatched background image (thin diagonal lines, `--text` at 9%, 8px apart) that marks "the function works here". Without script the container shows only a centered `work-area__notice` (`role="note"`, on `--surface`): "Sorry, but JavaScript is needed for this functionality.", written in a `<noscript>` and localized from the catalog at render time. When the function starts, set `data-ready` on the container: the hatch and padding go and the function fills the area.
- The notice is information, not an error: no toast, no close button. Only the container is affected; never blank the page or leave an empty container.
- The `LiveStream`, `DevOps`, `Infra` and `Market` scenarios are client-rendered React demos. In an app, their tables and stats are server-rendered, and only the live updates sit in a work area.

## Live data

- Keep the socket in a plain module (`live-socket.js`): state (`connecting`, `live`, `reconnecting`), exponential backoff, bad-frame reporting and staleness derived from the time of the last frame. The framework binding (a hook) is a dozen lines.
- On loss, keep the last values on screen at `--opacity-stale` (70%), show the connection word, and show a persistent `ErrorBlock` with the endpoint as a mono line, retry and close. Never blank the screen and never toast.
- A frame that does not match the expected schema version is a `Notice` with both versions in mono, not an error: the screen still works.
- Pause and clear act on the visible log only; pausing the log does not pause the socket.
- Quantities that change direction use `Delta`: a glyph, the sign in the text and a screen-reader label, with the tone saying whether the change is good (an error rate falling is `success`). Never color alone.

## Scenarios

[scenarios.jsx](scenarios.jsx) assembles the building blocks into whole screens, each with its data simulated: `LiveStream` (a WebSocket to another service, live program data), `DevOps` (delivery: pipelines, environments, incidents, review queue), `Infra` (capacity: clusters, busiest nodes, alerts), `Market` (stock exchange: watchlist with sparklines, order book, trade tape) and `Rightsize` (a decision over dense numbers: a threshold, verdict rows in groups, a spend chart with a forecast, a what-if plan with a limit and commands to copy). Start from the nearest one.

## Quick check

Before concluding a screen, besides the verification in [STYLES.md](../../STYLES.md): is there a single primary action per region? Does every state have text besides color? Does every error close and none vanish by itself? Are row targets ≥28px (≥40px on touch, through `TouchTarget`)? Are all buttons in a row the same height? Are fields built from the field family, with `--border-strong` outlines? Are tones only the five in `TONES`? Does each verdict have one tone and a word, and does each chart have a caption and a table twin? Is all text read from the catalog, with only logical utilities, and does the screen hold up in the pseudo-locale and in a right-to-left locale?
