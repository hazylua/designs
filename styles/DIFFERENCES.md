# Differences: what you described, what exists in the repositories, the image and the system

> **Historical.** This compares sources as of 4.1.0 and earlier, and is not normative. Links to the category READMEs and doctrines point to files removed in 5.0.0; read them at the tag: `git show v4.1.0:styles/utility-apps/doctrines.md`.

A comparison of four sources: [STYLES.md](../STYLES.md) and [AGENTS.md](../AGENTS.md) (what you described), `fluffy-companion`, `dd2-companion` and the chat image. The last column of the tables is the decision recorded in `/styles`.

**Scope of the analysis.** I read all the CSS of both repositories, the `.tsx` and `.ts` where something was in doubt (errors, theme, notices, formatting) and the image. I did not audit the request-state logic inside the components. Values from the image are eyeballed from a 2× capture; values from the repositories are read from the code. i18n findings come from searching both repositories for catalogs, `Intl` use, `lang`/`dir` and physical CSS properties.

**The reference folders were only read.** Nothing in `fluffy-companion`, `dd2-companion` or `charts/` was changed. Every "change" listed below is a suggestion for if you ever adopt the system there, not something that was done.

**Current state of the system:** the only palette is `neutral` (from the image); the `teal-warm` palette of the repositories was removed in revision 5, and the theme machinery stays for adding another; theme and mode (light/dark) are separate axes; and internationalization is mandatory, with the English source language, logical layout properties and a right-to-left locale in the test set.

## 1. Quick read

- **Both repositories already follow most of STYLES.md**: no skeuomorphism, no gradients, no toasts, almost no motion, well-resolved borders. dd2's `theme.css` is an identical copy of fluffy's (verified with `diff`), so the two already are one system.
- **What diverges most from what you described:** (a) technology, since both use CSS Modules and neither uses Tailwind; (b) errors without a close button; (c) controls that are too small; (d) contrast of chips and of the "stale" state; and now (e) **internationalization: neither repository has any.** Their text is inline in the components, sentences are assembled by concatenation, and layout uses physical CSS properties.
- **The image is another category, not a variation.** It is roomier (16px, 20px radius, pills) and less dense than the apps (14px, 6px radius). After revision 2 both categories share the same light rounding and compact padding; the image keeps its larger type and spacing. So the system has two categories with a common DNA, instead of one set of values.
- **The color difference between the image and the apps became a theme, not a conflict.** Neutral greys and ink (image) are the system's palette. The apps' warm greys and teal were a second theme, `teal-warm`, until revision 5 removed it.
- **The image does not contradict STYLES.md, but covers half of it:** it shows no loading, error, empty or large-screen states, and no right-to-left layout. Those parts were derived from STYLES.md and are marked as such.
- **What "no message catalog" means.** A message catalog is a set of per-language files that map a stable identifier to the text shown, for example `en.json` holding `"version.mismatch": "Plugin/UI version mismatch…"`. The code then says which message to show (`t("version.mismatch")`), and each language's file says what it reads. Both repositories instead type the English text directly into the components (for instance dd2's `App.tsx` contains the literal sentence "Plugin/UI version mismatch: the game sends snapshot version…"). Without a catalog, adding a second language means editing every component and hunting for strings.
- **The image itself shows an i18n inconsistency:** German labels with amounts written in English style (`€0.0500`). In `de-DE` that amount is `0,0500 €`.

## 2. Values side by side

| Item | STYLES.md / AGENTS.md | fluffy | dd2 | Image (estimated) | System |
|---|---|---|---|---|---|
| Technology | React + Tailwind | React + CSS Modules | React + CSS Modules | n/a | Tailwind v4 theme in `tokens.css`; same variable names as the apps |
| Spacing | n/a | 4/8/12/16/24 | same | 12–16 | 4/8/12/16/24 and 32 (Tailwind's scale) |
| Body | compact | 14px | 14px | ~16px | 14px utility, 16px conversational |
| Sizes in use | n/a | 11,12,13,14,15,16,18,20 | same | ~13, 15–17 | 12/13/14/16/18 |
| Radius | n/a; light rounding (feedback) | 6px; pill (999px) | same | ~20px bubble, ~12px card, pill | **3 / 4 / 8 / 12**, pill only for chips and dots (revision 2: smaller than every source) |
| Page background | bands must not blend (feedback) | `#f6f5f2` | same | white | `--bg` in utility (`#f1f1f1` in `neutral`, darker than the sources so the step to `--surface` is visible); `--surface` (white) in chat, with the header and field bands on `--bg` |
| Surface / card | n/a | `#fff` | same | card `#fafafa`, bubble `#f0f0f0` | `--surface`; chat card on `--bg`; bubble on `--surface-2` |
| Border | well resolved | 1px `#d9d6cf` | same | 1px light grey | 1px `--border`; fields use `--border-strong` |
| Accent | sober | `#2f6f8f` | same | black (send, emphasis) | `neutral` `#111111` (ink) |
| Status (green/amber/red) | n/a | `#2e7d4f` / `#9a6a00` / `#b3261e` | same | amber in the notice | Light: `neutral` `#25683f` / `#835a00`; red `#b3261e`; dark as in the apps |
| Chip tint | n/a | 16% and 18% | 16%, 18%, 20% | n/a | 12% |
| Shadow | subtle allowed; hard, not soft (feedback) | one inset strip and one ring | none | none | **hard** (no blur): `shadow-edge` under the header band, `--edge-shadow-up` over the footer and the message field, `shadow-pop` on floating layers; nothing else |
| Gradient | avoid | none | none | none | none |
| State edge | discreet accents | `border-left` 3px (notice), 4px (banner) | 3px (card) | inset rounded 4px bar; 4px strip on top of the card | 3px/4px on the inline-start border in utility; inset and top in chat |
| Motion | minimal, fast | none | 200, 260 and 320ms | n/a | transitions at most 200ms (120ms response, 200ms entry); continuous accents (pulse, wave, glow, spinner) only while the state they show is real |
| Reduced motion | mandatory | n/a (no animation) | handled in 3 files | n/a | global rule in `tokens.css` |
| Error | persistent, closable, no toast | `role="alert"`; close in 1 of 12 places | notice with no `role` and no close | not shown | `ErrorBlock` / `ErrorNotice` with close and try again |
| Minimum target | "adequate" | 22–28px | 22px | 40px (send) | 28px fine pointer, 40px touch |
| Theme and mode | n/a | one picker: system / light / dark (`data-theme`) | same | light only | two axes: theme (`data-theme`) and mode (`data-mode`) |
| Font | n/a | Segoe UI Variable, Cascadia Mono | same | neutral sans + mono | the apps' stack for all interface text; Ubuntu 500, self-hosted, for the wordmark only |
| Message catalog | **mandatory** | none, text inline in `.tsx` | none | not visible (shows a `DE` tag) | `t()` from a catalog; examples ship en, pt-BR, ar and a pseudo-locale |
| Number/date formats | locale-aware | `Intl` with the runtime locale (`undefined`) | `Intl` plus a hard-coded `k`/`M` suffix and `%` | English style next to German labels | `Intl` with the active locale, never a fixed one |
| `lang` / `dir` | declared | `lang="en"` fixed, no `dir` | same | n/a | set from the active locale and updated on change |
| Layout direction | logical properties | 13 physical declarations | 10 physical declarations | not shown | logical utilities only; verified in Arabic |
| Text expansion | tolerate ≥40% | not audited | not audited | not shown | no fixed text widths; verified in the pseudo-locale at 390px |

The physical-declaration counts come from a search for `border-left`, `border-right`, `margin-left`, `margin-right`, `padding-left`, `text-align: left/right`, `left:`/`right:` and a physical `inset`. They exclude the inset `box-shadow` rail in fluffy's `GameList` and dd2's `clip-path` wipe, which are also direction-specific.

## 3. What changes in each source if you adopt the system

### fluffy-companion (`ui/src`)

| Change | Where | Why |
|---|---|---|
| Add a close button to persistent errors | 11 of the 12 `role="alert"` (only `QueuePanel` has "Dismiss"); `DegradedBanner` | STYLES.md: every error message is closable |
| Field outline in `--border-strong` | `.input` fields in `QueuePanel`, `ApiKeyForm`, `EntryDialog`, `SettingsDialog` | `--border` is 1.3 to 1.5:1; a field needs 3:1 |
| Darken `--accent`, `--success` and `--warning` ~2% in light (`teal-warm` only); chip tint 12% | `theme.css` and every chip | Chip text reaches 3.85:1 (amber) and 4.1:1 (green) over `--surface`; the target is 4.5:1, also over `--bg` |
| `theme.css` comes from `tokens.css` with `data-theme="teal-warm"`; `applyTheme.ts` writes `data-mode` | `theme/theme.css`, `theme/applyTheme.ts` (and its test), `ThemePicker` | `data-theme` is now the palette; the current picker only chooses the mode. To offer the neutral theme, add a second picker |
| Row targets from 22–28px to 28px; 40px on touch | `.small` (~22px tall), `.remove` (28), `.reveal` (28) | Accessibility on touch screens |
| Sizes 11 and 15px to 12 and 14/16px; the 20px glyph is an icon | `GameList .badge`, `PartyTable .youChip` (11); 15px titles | Five-step scale |
| 240px sidebar becomes a drawer below ~768px | `App.module.css` | STYLES.md: small screens |
| Do not migrate to Tailwind now | all CSS Modules | The variable names are the same; migrating only pays off in new code |
| **Introduce a message catalog and i18next behind the wrapper; move all inline text into it** | every `.tsx` (for example `SettingsDialog`, `ModTable`, `GameList`, `UserscriptDialog`, `ApiKeyForm`, `AccountMenu`) | STYLES.md and AGENTS.md: no inline text |
| **Stop assembling sentences** | `describeQuota.ts` (`` `Nexus API paused until ${until}` ``) and similar | Word order differs between languages; the catalog message takes the time as a placeholder |
| **Pass the app's active locale to `Intl`**, not `undefined` | `features/mods/format.ts`, `describeQuota.ts` | `undefined` uses the OS locale, which will not match a language the user picks in the app |
| **Set `lang` and `dir` from the locale** | `ui/index.html` (`lang="en"` is fixed) and the app root | Assistive tech, fonts and the browser's own controls read them |
| **Convert the 13 physical declarations to logical ones** | `border-left`, `text-align`, `margin-left`, `padding-left`, `border-right`, `right:`; the inset `box-shadow` rail in `GameList` becomes `border-inline-start` | Mirrors in right-to-left locales |
| Add a language picker next to the theme picker | `ThemePicker` area | Locale is user-selectable |

### dd2-companion (`web/src`)

| Change | Where | Why |
|---|---|---|
| Card entry 260ms to 200ms; detail-layer wipe 320ms to 200ms | `EncounterCard`, `EncounterDetail` | STYLES.md asks for fast motion; 200ms is the adopted ceiling |
| Stale state from 50% to 70% opacity | `.stale` | At 50% main text is 3.1:1 |
| Version-mismatch notice with `role="alert"` and a close button | `App.tsx` (`mismatch`) | Today it is an error with no close |
| A textual message when the connection drops and does not return | `useSnapshotStream` / `App.tsx` | Today only the "reconnecting" dot communicates the failure |
| Details button from 22px to 28px | `EncounterCard .open` | Minimum target |
| `theme.css` stops being a copy: import `tokens.css` (or copy from it) and pin `data-theme="teal-warm"` | `web/src/theme`, `App.tsx` | One source; keeps today's look |
| The light/dark picker writes `data-mode`, not `data-theme` | `App.tsx` (theme effect), `DisplayOptions` | `data-theme` is now the palette |
| **Introduce a message catalog and i18next behind the wrapper; move inline text into it** | `App.tsx`, `DisplayOptions.tsx`, `EncounterCard.tsx`, `EncounterDetail.tsx`, `PartyTable.tsx` | STYLES.md and AGENTS.md |
| **Replace the hand-built compact format** | `lib/format.ts`: `` `${oneDecimal.format(v / 1000)}k` `` | The `k`/`M` suffix is English; use `Intl.NumberFormat` with `notation: "compact"` (pt-BR gives "mil", Arabic its own word) |
| **Format percentages with `Intl`** | `formatShare` builds `` `${n}%` `` | The percent sign's position and form vary (`32 %`, `٣٢٪`) |
| **Convert the 10 physical declarations to logical ones** | `margin-left`, `border-left`, `text-align`, `margin-right`, `inset: 3px auto 3px 0` (the damage bar), the `clip-path` wipe | Mirrors in right-to-left locales; the wipe must start from the inline-start edge |
| Mirror the Back and Details arrows if they are directional | `EncounterDetail` | Direction-implying icons flip |
| Set `lang` and `dir` from the locale | `web/index.html` (`lang="en"` is fixed) | Same as fluffy |

### Chat image

| Change | Detail | Why |
|---|---|---|
| Darker field border | `--border-strong` (`#858585` in `neutral` light) instead of the image's light grey | A field outline needs 3:1 |
| 40px targets on header icons | The image shows ~24px icons | Touch |
| Ledger card in one color only | The image uses a three-color strip on top of the card | The strip is content identity, not system; one semantic color per card |
| Ledger card once, then only the counter | The image repeats a notice after every answer | STYLES.md: reduce redundant content |
| Notice text with no joke and no explanation of why | A notice starts with a keyword in 600 and ends with a fact | Specific, useful information |
| Added: sending, answer in progress, error, empty, loading history and large screen | See [conversational/doctrines.md](conversational/doctrines.md) | The image does not show them; they come from STYLES.md |
| Added: right-to-left layout, plural forms, locale-aware amounts | Verified in Arabic and in the pseudo-locale | The image shows a single left-to-right layout and English-style number formatting |

### Other differences found

- `charts/` (in this folder) uses Tailwind v4 but with a third palette: a navy dark default, series `#3987e5` and `#d95926`, 34px buttons, 4–9px radius, negative `letter-spacing`, 120ms transitions. It is also English-only with hard-coded `Intl` locales (`'en-US'`, `'en-GB'`) and no catalog. It has not been reconciled: your request was about the two repositories and the image. Bringing it onto `tokens.css` and the i18n layer is a natural next pass.
- Your `AGENTS.md` says to use Tailwind on every JavaScript frontend, but the two newest repositories do not. If the rule is meant for new code, it is worth saying so in `AGENTS.md`.

## 4. Decisions

**Settled by you:** the palette is neutral (from the image; `teal-warm` was dropped in revision 5) with room for more themes; everything in the project is written in English; every app and design system supports internationalization; and framework-agnostic options are preferred when implementing anything (i18next behind a thin React wrapper follows from that).

**Consequences already handled:**

- The accent is ink in `neutral`, so **links are always underlined**, at rest and on hover (otherwise they blend with text), and the `accent` chip barely differs from the `neutral` one by color; the chip's text and context say the state.
- The chat send button uses `--accent`: ink in `neutral`.
- Theme and mode became separate axes; the apps' `data-theme` attribute (which held light/dark) becomes `data-mode`.
- Layout uses logical properties only; the state edge sits on the inline-start side and mirrors in right-to-left locales.
- The examples read every string from a catalog. The engine is **i18next**, reached only through a wrapper in two parts: `core.js` is framework-agnostic (I ran it in plain Node, with no React and no DOM, and it resolved all six Arabic plural forms, pt-BR plurals and locale-aware numbers) and `react.jsx` is the only React-specific file. Swapping React for another framework rewrites that one file.
- i18next does not implement ICU MessageFormat natively: plurals use CLDR suffix keys (`key_one`, `key_other`…) and placeholders use `{{name}}`. That satisfies the STYLES.md rule (CLDR categories, named placeholders). If you ever want ICU syntax, `i18next-icu` is an optional plugin that swaps it in without touching the wrapper's API.
- The Arabic and Portuguese catalogs are sample translations that I wrote for the demo. Have a native speaker review them before any real use.

**Still open**, each one a line in `tokens.css`, the themes or the examples:

1. **Font.** The image looks like Inter; the apps use the system stack. Adding Inter means packaging it in the Tauri apps. A theme could override `--font-sans`, but none does today. Fonts for CJK, Thai and Indic scripts rely on platform fallbacks.
2. ~~**Button shape.**~~ Resolved in revision 2: no pills for buttons or fields; one 4px radius everywhere.
3. **The 200ms ceiling.** A number I chose; STYLES.md only says "fast".
4. **`neutral` values.** They were estimated from the image, not measured. The first estimates (`#fafafa`, `#f0f0f0`, `#e2e2e2`, `#111`, `#666`) are historical: revision 2 widened the surface steps, and the current values are in `themes/neutral.css`. If you have the original specification, replace them in `themes/neutral.css` and run `node styles/themes/check.mjs`.
5. **Which locales to ship in a real app.** The system requires the source language and one right-to-left locale for testing; which languages users get is a product decision.

## 4b. Revision 2: feedback on the book

Your feedback after seeing the design system, and what changed in the repository (every item is also in the published "Self" design system):

| Feedback | What changed |
|---|---|
| A chip's label does not look centered | `Chip` is a fixed 20px flex box with `leading-none` and cap-height trimming (`common/examples.jsx`); measured: the label box is centered on both axes |
| Technical text should always use the monospaced font | New rule in STYLES.md ("Technical text") and DNA #6; `Mono`, `mono` table columns, `mono` chips and the `<m>` catalog tag; locale codes, ids, hosts, versions, times, numbers are all mono now |
| Dislikes heavy padding and heavy rounding; little contrast between border and background | Radii 3/4/8/12 (were 4/6/12/20); `PillButton` is now `OutlineButton` (`px-2.5 py-1`, 4px, `--border` hairline on `--surface`); danger button `px-3 py-1`; composer is a card-radius field with a square send button; header icon buttons are squares; the session pill is a compact `SessionCounter`; secondary hover goes to `--border-strong`, not accent |
| Header and page blend; only the bottom shadow separates them. Likes shadows that are not soft | Surface steps widened in both themes (and `check.mjs` now fails if `surface` vs `bg` or `surface-2` vs `surface` is under 1.08:1, or the border under 1.1:1 on `bg`); header and message field are bands on `--bg` over a `--surface` conversation; shadows are hard: `shadow-edge` `0 2px 0` and `shadow-pop` `0 3px 0`, no blur |
| The reference image's content is repeated everywhere | The recipe chat, the game-fight table and the "game folder" error are gone. New examples and five scenarios: live WebSocket telemetry, chat with meta-information, DevOps dashboard, infra dashboard, stock exchange |

Light-mode state colors were darkened a little more (`neutral` success `#25683f`; `teal-warm` accent `#2a6482`, success `#236540`, warning `#7a5300`, danger `#aa231c`) because the darker `--bg` lowered chip contrast, and the checker still passes at 4.5:1. The scenarios' catalogs (English, Portuguese, Arabic, pseudo) were written by me: have a native speaker review the Portuguese and Arabic.

### Revision 3: HTML first, script second

New directive: serve plain HTML wherever possible, keep the page usable with scripting disabled, and where script is unavoidable show a script-required message in the function's own container.

| Directive | What changed |
|---|---|
| HTML first, script second | New section in STYLES.md (doctrine) and AGENTS.md (technology: server or build-time rendering, React as the enhancement layer, forms and cookies for preferences, test with scripting disabled); DNA #13 in the README; "Without script" in the utility doctrines |
| A centered "JavaScript is needed" message over a hatched working area | `.work-area` and `.work-area__notice` in `tokens.css` (plain CSS, `data-ready` removes the hatch); the hatch is thin diagonal lines in the text color at 9%, matching the pattern you attached; reference page `utility-apps/html-first.html`, checked with and without script |

The existing React scenarios are client-rendered demos and were not converted to server rendering.

### Revision 4: feedback on five components, plus motion and glow

| Feedback | What changed |
|---|---|
| Message box: icon too small and ugly; the button is big and not part of the box | The send button is the field's end cap (full height, one divider, shared rounded corners), with a 20px SVG arrow; disabled it goes to `surface-2` with a muted icon |
| Beige ledger card: if the box equals the background, use a dotted border | The ledger card has no fill and a dotted `border-strong` border, with dotted leaders from label to value; a general rule (DNA #15) |
| Meter too basic; text just sits there | Meter: inset track, hatched fill, bright cap, threshold ticks, caption row, optional glow; stat, ledger and panel text got hierarchy (muted label, heavy value, tone color); DNA #16 |
| Never use Unicode icon-characters | New "Icons" rule in STYLES.md and AGENTS.md; `common/icons.js` and `Icon`; every glyph (menu, new, close, send, counter, delta triangles) is now SVG |
| Misaligned status text; add pulsing; waving pulse for loading as an option for borders and text; soft glow as an option | `.pulse-dot` paced by state, `.wave-text`, `.wave-border`, `[data-glow]` in `tokens.css`; Connection, Button (`loading`), Panel (`loading`), Stat (`loading`) and `glow` props use them; all stop under reduced motion |

The two apps in the reference folders were not audited for this directive.

### Revision 5: the beige palette is removed

The `teal-warm` theme (warm greys and a teal accent, from the two apps) is deleted: `themes/teal-warm.css`, its import, its catalog keys and its picker option. `neutral` is the only palette; the theme picker is hidden until a second one exists, and `_template.css`, `check.mjs` and the "to add a theme" steps still work. Rows and notes elsewhere in this file that mention `teal-warm` describe the apps' own palette or earlier revisions. Migrating the apps onto the system would now also mean moving them to neutral.

### Revision 6: the hazylua:// wordmark

| You asked | Applied |
|---|---|
| Add the logo as branding for the apps: Ubuntu, "hazy" and "://" neutral gray, "lua" the theme's accent (deep purple as given), transparent, editable text | `brand/hazylua-logo.svg` (one `<text>` with a `<tspan>` per part), `.brand` classes and `--brand-haze`, `--font-brand` in `tokens.css`, `Brand` in `common/examples.jsx`, a "Branding" section in `STYLES.md` and `AGENTS.md`, the wordmark in every scenario header (`AppShell` and `ChatHeader` take `brand`) and in `html-first.html` |

Decisions: in apps "lua" is `var(--accent)`, which is ink in `neutral`; the purple is only the standalone file's fallback. The gray is `#d1d5db` on dark and a darker `#6b7280` on light, because `#d1d5db` on white is about 1.5:1 and the handle would disappear. The font is not bundled (see brand/README.md). (Revision 7 moved `--brand-haze` into the themes and darkened the light value again, to `#5b6270`, which keeps 4.5:1 on `--bg`, `--surface` and `--surface-2`.)

### Revision 7: fine-tune and Catalyst conventions

You asked to fine-tune the system, remove its inconsistencies and root it in how Tailwind Catalyst works. An audit of every file in `/styles` found drift between the docs and the code and a few visible bugs; the look stays (hard shadows, mono technical text, tokens, HTML first) and the structure follows Catalyst.

| Found | What changed |
|---|---|
| Components were shaped ad hoc: mega-props, mixed `className` handling, buttons and links mixed | New "Component conventions (after Catalyst)" in STYLES.md (doctrine) and "Components" in AGENTS.md (implementation): one element per component, composition with `data-slot` parts spaced by the parent, `className` for layout merged last with `cx`, one `Link` seam with `href` turning a Button into a link, variant colors as CSS variables, one focus ring (`focusRing`), `TouchTarget` for 40px coarse-pointer targets, split `variant`/`size` |
| Catalyst takes `data-hover`/`data-focus` from Headless UI, which needs script | Recorded deviation: hover and focus stay native pseudo-classes, app state uses `aria-*` and `data-*` attributes, no Headless UI dependency |
| `Chip` called its accent tone `active` while rails, `Meter`, `LedgerCard` and `data-glow` said `accent`; `glow` was sometimes a boolean | One closed vocabulary, `TONES` (`neutral`, `accent`, `success`, `warning`, `danger`); `glow` is a tone string or empty; `loadTone(ratio)` for loads |
| Buttons of different heights (small 23px, primary and secondary 2px apart); no `ghost` or `icon` variant | `Button` takes `variant` (`primary`, `secondary`, `danger`, `ghost`, `link`, `icon`) and `size` (`sm`, `md`); every variant has a border, transparent where invisible, so all are `--control-h` (28px) tall |
| Forms were loose markup | The field family: `Field`, `Label`, `Description`, `ErrorMessage`, `Fieldset`, `Legend`, `Input`, `Select`, `Textarea` |
| Only the header cast a shadow, though STYLES.md asked every band for one | Header, footer and message field all cast a hard edge shadow toward the content; bottom bands use `--edge-shadow-up` |
| Magic values: 3px/4px rails, 70% stale opacity, the meter's hatch and cap, `--ease-out` overriding Tailwind's `ease-out`, Tailwind's default radii and blurred shadows still available | Tokens `--rail`, `--rail-strong`, `--opacity-stale`, `--hatch`, `--meter-cap`, `--control-h`; `--ease-out` renamed `--ease-enter`; Tailwind's default `--radius-*`, `--shadow-*`, `--inset-shadow-*`, `--drop-shadow-*` reset |
| `--brand-haze` lived outside the themes and its light value was under 4.5:1 on `--bg` | It moved into the themes, darker on light; `check.mjs` also checks it, `--scrim` and that the two dark blocks are equal |
| Tints of 10% in the conversational notice, focus offsets of 1px and 2px, a 40% opacity rule that contradicted the send button's disabled look, title, meter and send-button sizes that differed between docs and code | 12% tint everywhere, one 2px focus offset, the contradictory rule removed, docs matched to the code (14px screen title, 8px meter, 48px send button, 16px side padding, 1040px frame with a 280px aside) |
| Table cells drifted from their headers in Arabic; counts were not mono; the script-required notice and the plain-HTML page had text outside the catalog | Cells wrap values in `bdi` instead of `dir` on the `td`, headers have `scope="col"`; counts and ages sit in `<m>`; new catalog keys (`noscript.notice`, `value.none`, `version.label`, `composer.label`, `prefs.apply`, `filter.*`, `html.*`, `range.lastHours`) |
| No automated check besides contrast and version | `npm test` at the root runs plain-Node checks: catalog and plural parity, placeholders and `<m>` tags, no physical utilities, no Unicode icons, no white/black utilities or hex colors in JSX, tone names, themes and version |

### Revision 8: data and decisions, after ScarabEV (4.1.0)

The patterns in "Data and decisions" were suggested by [ScarabEV](https://doobyy.github.io/ScarabEV/), a tool for deciding which Path of Exile scarabs to sell. Only the patterns were taken, written under this system's rules; no content, color or asset came with them.

| ScarabEV | This system | Why |
|---|---|---|
| The row tint and dot could say one thing while the badge and difference said another | One tone per row, computed once | A row must not argue with itself |
| Color and dot alone carry the verdict on phones | The word moves beside the name | Color is never alone |
| Tabs and rows are buttons or clickable elements with no state attribute | Links with `aria-current`, real checkboxes, `aria-sort` | HTML first; state lives in attributes |
| Content rendered by script | Sparklines and charts drawn by the server, with a table twin | HTML first |
| Chart palettes named forest, copper and ruby | `--series-*` avoids green, amber and red and is validated for color-blind separation | Those hues mean state here |
| Blurred shadows, a radial page gradient, a blurred header | Not taken | Shadows are hard; gradients are rare |
| Toasts | `CopyButton` reports in its label; errors are persistent | No toasts |
| Unicode arrows and triangles | SVG icons | Never Unicode icons |
| Numbers in a proportional face with tabular figures | Mono | Technical text is mono |
| Labels at 7 to 10px, heavy uppercase | 12px minimum, no uppercase for meaning | Legibility; uppercase does not translate |
| Rows dimmed to 45% | `--opacity-stale` (70%), which keeps contrast | Rows left out must stay readable |
| A dashed upload box | Dotted | A box the same color as what it sits on is dotted |
| A violet color for every money value | Not taken | Five tones, one accent |
| No `:focus-visible` or `prefers-reduced-motion` rules | The one focus ring; the reduced-motion rule | Accessibility |

## 5. Changes to your directives

**Applied in this pass** (your original `STYLES.md` and `AGENTS.md` were backed up outside the project before editing):

- Both files were translated to English; every other file and folder in the project was renamed and written in English (`utility-apps`, `conversational`, `doctrines.md`, `examples.jsx`, `DIFFERENCES.md`).
- `STYLES.md`: new **Internationalization** section (mandatory rules), "internationalization" added to the scope sentence, and a new item in the verification list.
- `AGENTS.md`: new **Language** section (everything in English, English as the source language) and new **Internationalization** section (catalog, i18next behind a wrapper, CLDR plurals, `Intl`, `lang`/`dir`, logical Tailwind utilities, test locales).

**Applied in the follow-up pass:**

- `AGENTS.md`: new **Framework-agnostic by default** section: prefer standards and libraries with a framework-independent core; keep logic in plain modules and the framework in a thin layer at the edge; tokens are CSS variables; justify a framework-specific choice. It did not exist before: `STYLES.md` was already framework-agnostic for design, but nothing covered implementation choices.
- `AGENTS.md`: the i18n library is now i18next, accessed only through the wrapper in `/styles/i18n` (replacing the earlier "an ICU library such as react-intl").
- `STYLES.md`: a one-sentence definition of a message catalog, and plural rules named as CLDR categories.
- `/styles/i18n` split into `core.js` (framework-agnostic), `react.jsx` (thin binding) and `messages.js` (catalogs in i18next's format).

**Still proposed, not applied:**

- **STYLES.md, errors:** distinguish an operation error (always closable) from field validation (clears when the field is corrected). Today the literal rule would require a close button on every field message.
- **STYLES.md, motion:** add a numeric ceiling, such as 200ms.
- **STYLES.md, contrast:** add 4.5:1 for text and 3:1 for field outlines.
- **STYLES.md, references:** cite [styles/README.md](README.md) as the index of existing categories.
- **AGENTS.md:** clarify whether CSS Modules is acceptable in existing code.
