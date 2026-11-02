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

## Without script

- **HTML first.** Header, status footer, tables, filters (a GET form), disclosure (`details`) and the theme, mode and language pickers (forms that set a cookie) work with scripting disabled. The page is server-rendered or pre-rendered in the user's locale, with `lang`, `dir`, `data-theme` and `data-mode` already in the markup. See [html-first.html](html-first.html).
- **A function that needs script** (a live view, a chart) lives in a `work-area` container: a 1px bordered area with a hatched background image (thin diagonal lines, `--text` at 9%, 8px apart) that marks "the function works here". Without script the container shows only a centered `work-area__notice` (`role="note"`, on `--surface`): "Sorry, but JavaScript is needed for this functionality.", written in a `<noscript>` and localized from the catalog at render time. When the function starts, set `data-ready` on the container: the hatch and padding go and the function fills the area.
- The notice is information, not an error: no toast, no close button. Only the container is affected; never blank the page or leave an empty container.
- The `LiveStream`, `DevOps`, `Infra` and `Market` scenarios are client-rendered React demos. In an app, their tables and stats are server-rendered, and only the live updates sit in a work area.

## Live data

- Keep the socket in a plain module (`live-socket.js`): state (`connecting`, `live`, `reconnecting`), exponential backoff, bad-frame reporting and staleness derived from the time of the last frame. The framework binding (a hook) is a dozen lines.
- On loss, keep the last values on screen at `--opacity-stale` (70%), show the connection word, and show a persistent `ErrorBlock` with the endpoint as a mono line, retry and close. Never blank the screen and never toast.
- A frame that does not match the expected schema version is a `Notice` with both versions in mono, not an error: the screen still works.
- Pause and clear act on the visible log only; pausing the log does not pause the socket.
- Quantities that change direction use `Delta`: a glyph, the sign in the text and a screen-reader label, with the tone saying whether the change is good (an error rate falling is `success`). Never color alone.

## Scenarios

[scenarios.jsx](scenarios.jsx) assembles the building blocks into whole screens, each with its data simulated: `LiveStream` (a WebSocket to another service, live program data), `DevOps` (delivery: pipelines, environments, incidents, review queue), `Infra` (capacity: clusters, busiest nodes, alerts) and `Market` (stock exchange: watchlist, order book, trade tape). Start from the nearest one.

## Quick check

Before concluding a screen, besides the verification in [STYLES.md](../../STYLES.md): is there a single primary action per region? Does every state have text besides color? Does every error close and none vanish by itself? Are row targets ≥28px (≥40px on touch, through `TouchTarget`)? Are all buttons in a row the same height? Are fields built from the field family, with `--border-strong` outlines? Are tones only the five in `TONES`? Is all text read from the catalog, with only logical utilities, and does the screen hold up in the pseudo-locale and in a right-to-left locale?
