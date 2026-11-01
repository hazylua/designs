# Changelog

The design system in `/styles` follows [semantic versioning](https://semver.org). The current version is in [VERSION](VERSION), repeated as `--ds-version` in [tokens.css](tokens.css). Every released version is a git tag (`v3.1.0`).

- **MAJOR**: something an app must change to keep working or looking right (a rename, a removed token, component or theme, a changed value such as a radius, a rule that now forbids what an app did).
- **MINOR**: something new that changes nothing existing (a component, a token, an option, a rule that only adds).
- **PATCH**: a fix or a documentation change that needs nothing from apps.

How an app uses this file: it records the version it follows in a `DESIGN_SYSTEM_VERSION` file at its root ([AGENTS.md](../AGENTS.md), "Versioning"). To update, read every entry **newer than that version**, apply each item under **Breaking** (each one says what to do), take what you want from **Added**, then write the new version into the file. `node styles/check-version.mjs <app-folder>` prints exactly those entries.

Entry format: `## [x.y.z] - date`, then optional `### Breaking` (each item ends with "Do: …"), `### Added`, `### Changed`, `### Removed`.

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
- **`DataCard` takes `columns` and `rows`** instead of fixed game columns.

### Added

- `Mono`, `Delta`, `Stat`, `Meter`, `Panel`, `Table`, `AppShell`, `MetaMessage`, `Preferences` and the `<m>` catalog tag.
- Five scenarios: live WebSocket telemetry (with `live-socket.js`), chat with meta-information, DevOps, infra and stock exchange.
- `format` additions: `decimal`, `signed`, `signedPercent`, `percent`, `currency`, `unit`, `time`.
- Rules: shadows are hard; light rounding and padding; quiet borders.

## [1.0.0] - 2026-11-01

### Added

- The first version: `STYLES.md` and `AGENTS.md` directives; `/styles` with `tokens.css`, the `neutral` and `teal-warm` themes (light and dark), the contrast checker, the `utility-apps` and `conversational` categories with doctrines and examples, the i18next wrapper and catalogs (English, Portuguese, Arabic, pseudo-locale), and `DIFFERENCES.md`.
