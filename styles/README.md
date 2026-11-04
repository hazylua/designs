# Design system: /styles

Visual reference by category, derived from [STYLES.md](../STYLES.md), `fluffy-companion`, `dd2-companion` and the reference chat image, then revised by your later feedback (hard shadows, distinct bands, light rounding, mono technical text). The differences between those sources and the decisions taken are in [DIFFERENCES.md](DIFFERENCES.md).

## Versioning

The system is at the version in [VERSION](VERSION) (also `--ds-version` in [tokens.css](tokens.css)); [CHANGELOG.md](CHANGELOG.md) lists every version. Apps record the last version they follow in a `DESIGN_SYSTEM_VERSION` file at their root, so that someone (or an agent) updating them reads only the entries newer than that, applies the **Breaking** items and writes the new version back: `node styles/check-version.mjs <app-folder>`. Rules for bumping the version and for apps are in [AGENTS.md](../AGENTS.md), "Versioning".

## Precedence

1. [STYLES.md](../STYLES.md): mandatory rules. Nothing here contradicts them.
2. The relevant category (parent style and doctrines).
3. [tokens.css](tokens.css), the themes and the `examples.jsx` files.

## Layout

```
styles/
  tokens.css            tokens and Tailwind v4 theme; imports the themes
  themes/               one palette per file (neutral) + template + contrast checker
  i18n/                 core.js (framework-agnostic, wraps i18next; `format` over Intl), react.jsx (thin binding), messages.js (catalogs)
  brand/                the hazylua:// wordmark: README.md (rules) and hazylua-logo.svg (editable text)
  common/               examples.jsx, icons.js and chart.js: the DNA's shared pieces (helpers cx, focusRing, control, TONES, loadTone, useEnhanced,
                        useThemeAttributes; components TouchTarget, Link, Compact, Brand, Icon, Mono, Heading, Subheading, the field family Field,
                        Label, Description, ErrorMessage, Fieldset, Legend, Input, Select, Textarea, Slider, Switch, Upload; Chip, Delta, Stat,
                        Meter, Panel, Table, Dot, Spark, Trend, Chart, SeriesKey, Estimate, Help, Counter, Output, Tabs, Tab, SegmentedLinks,
                        Segmented, Preferences). chart.js is chart geometry in plain functions: no framework and no DOM
  checks/               plain-Node checks that `npm test` runs (catalog parity, utilities, icons, colors, tones)
  utility-apps/         category: tools, dashboards, tables, forms, charts (examples.jsx, scenarios.jsx, live-socket.js, html-first.html, decisions.html)
  conversational/       category: chat and question-and-answer interfaces (examples.jsx, scenarios.jsx)
  VERSION, CHANGELOG.md the version (semantic) and what changed in each one, with a "Do:" for every breaking item
  check-version.mjs     checks the system's own version files and, given an app folder, prints what the app has to apply
  DIFFERENCES.md        changelist against the sources
```

## Categories

| Category | What for | Sources |
|---|---|---|
| [utility-apps](utility-apps/README.md) | Tools, dashboards, managers, tables, forms and charts; mouse and keyboard first | fluffy-companion, dd2-companion |
| [conversational](conversational/README.md) | Chat and question-and-answer interfaces; phone first | reference chat image |

A screen of another kind (games, marketing) has no category yet. Use `STYLES.md` and the common DNA below, and create the category when the pattern repeats.

## Common DNA

What both categories share, and what makes the result recognizable as one family:

1. **Border before shadow, and shadows are hard.** Delimit with a 1px `--border`. Depth comes from the surface step (`--bg` → `--surface` → `--surface-2`), and the three steps are visibly apart in every theme (`check.mjs` enforces it). Shadows have no blur: `shadow-edge` (`--edge-shadow`) is the hard edge a header casts downward, `--edge-shadow-up` the same edge cast upward by a band at the bottom (status footer, message field), `shadow-pop` the hard offset of a floating layer (menu, popover). Nothing else casts a shadow.
2. **A band never blends into its content.** Utility screens: header and footer on `--surface`, content on `--bg`. Conversational: the conversation on `--surface`, the header and the message field on `--bg`. In both, every band (header, footer, message field) has a border facing the content and a hard edge shadow toward it: down from the header, up from the footer and the message field.
3. **State edge.** A thin strip of one semantic color marks state or emphasis on notices and cards: on the inline-start side (utility) or on top and inset (conversational). Width encodes severity, through two tokens: `--rail` (3px) for a notice or a card's state, `--rail-strong` (4px) for an error.
4. **State tint.** Background = the semantic color at 12% in every category and component (chips, notices, error blocks), text = the full semantic color. Chips are 12px/600 pills, 20px tall, their label centered on both axes (flex centering, `leading-none`, cap-height trim). The text always says the state; color only reinforces it.
5. **One accent color.** `--accent` serves interaction: link, selection, progress, primary action. Green, amber and red exist only for state, so chart series use their own palette (`--series-1` to `--series-6`), which avoids those hues. The accent belongs to the theme (ink in `neutral`). That is why code uses `bg-accent` and never a fixed color.
6. **Technical text is always mono.** Numbers and quantities, identifiers, paths, hosts, URLs, versions, hashes, timestamps, tickers, locale and theme codes, commands and log lines use `font-mono` (the `Mono` component, a `mono` column in `Table`, `mono` on `Chip`, `<m>` in catalog messages), always `dir="ltr"` and `tabular-nums`, numeric columns aligned to the inline-end side. Prose, names and labels never are.
7. **Secondary text is `--text-muted`, never lighter.** Metadata 12px, supporting text 13px.
8. **Theme and mode are separate axes.** Theme is the palette (`data-theme`); mode is light, dark or system (`data-mode`). Every theme exists in both modes. Apps offer both pickers; "system" removes `data-mode`.
9. **Minimal motion.** 120ms for touch and hover response, 200ms for an element entering (`--ease-enter`), nothing above 200ms, always under `prefers-reduced-motion` (see [tokens.css](tokens.css)). Continuous accents (pulse, wave, glow, spinner) run only while the state they show is real.
10. **Focus always visible.** One ring everywhere: `outline: 2px solid var(--focus)` with offset 2px, written once as `focusRing` in [common/examples.jsx](common/examples.jsx) (and in the base layer of [tokens.css](tokens.css) for plain HTML). A control made of parts (the message field) rings the whole.
11. **Persistent, closable error.** A block or notice in the affected region, with `role="alert"`, a close button, a recovery path, and no toast or automatic removal. Details in each category.
12. **Light rounding, light padding, quiet borders.** Radii are small (`--radius-sm` 3, `--radius-ctl` 4, `--radius-card` 8, `--radius-bubble` 12px); pills only for chips and dots. Tailwind's default `--radius-*`, `--shadow-*`, `--inset-shadow-*` and `--drop-shadow-*` scales are reset in [tokens.css](tokens.css), so only the system's radii and hard shadows exist. Every button variant is `--control-h` (28px) tall, with `px-3` padding; a variant without a visible border keeps a transparent one so heights match. The `sm` size (table row actions) has `px-2` and `--text-meta` text but is never under 28px; the `icon` variant is a 32px square. A secondary control's border is `--border`, close to its background, and strengthens to `--border-strong` on hover; only text fields use `--border-strong` at rest.
13. **HTML first, script second.** Content, navigation, tables, filters, forms and preferences are plain HTML and CSS and work with scripting disabled; script enhances. A function that truly needs script shows, inside its own container, a centered "Sorry, but JavaScript is needed for this functionality." over the hatched `work-area` background (plain CSS in [tokens.css](tokens.css), reference page [utility-apps/html-first.html](utility-apps/html-first.html)). The message is localized catalog text rendered into the HTML by the server or at build time. Only that region is affected.
14. **SVG icons only.** Never a Unicode character as an icon: [common/icons.js](common/icons.js) holds the path data and `Icon` renders it (`currentColor`, 2px round stroke). A mark that does not stand for data or an action is left out.
15. **Same color, dotted border.** A box with no fill of its own, or the same color as what it sits on, is delimited with a dotted `--border-strong`; a box of a different color uses the solid `--border` hairline. The ledger card is the reference.
16. **Text has hierarchy and accent; things on a line align.** Small muted label over a heavy mono value, tone color on state-bearing values, dotted leaders from label to value, meters with a caption row; dots, icons, chips and text share a vertical center.
17. **Motion and glow accents, as options.** `.pulse-dot` (a soft halo, paced by state: 2.4s live, 1.2s connecting, 0.9s reconnecting), `.wave-text` and `.wave-border` (a highlight waving across text or a border while loading), and `data-glow` (a soft colored halo, off by default; its value is a tone, `data-glow="accent"`, never a yes/no). Plain CSS in [tokens.css](tokens.css); all stop under reduced motion.
18. **The wordmark.** `hazylua://` + the tool's name in every header: "hazy" and "://" in `--brand-haze`, "lua" in the theme's `--accent`, the name in `--text`; Ubuntu 500 (`--font-brand`); text, never an image; never translated or mirrored. Plain CSS `.brand` in [tokens.css](tokens.css); rules and the editable SVG in [brand/](brand/README.md).
19. **Internationalization built in.** No inline text, locale-aware formatting, logical layout properties, room for expansion. See the next section.
20. **Five tones, one vocabulary.** `neutral`, `accent`, `success`, `warning`, `danger` (`TONES` in [common/examples.jsx](common/examples.jsx)) name every tone prop, rail, meter, chip, notice and glow. There is no `active` or `muted` tone.
21. **Data and decisions.** A screen that helps someone decide says what the numbers mean, how far to trust them and what to do next: one tone per verdict, estimates that look like estimates, a stated source and age, charts with a caption and a table twin. Doctrine in [STYLES.md](../STYLES.md), values in [utility-apps/doctrines.md](utility-apps/doctrines.md), plain-HTML reference in [utility-apps/decisions.html](utility-apps/decisions.html).
22. **Component conventions (after Catalyst).** One element per component, composition with `data-slot` parts spaced by their parent, `className` for layout merged last with `cx`, one `Link` seam (`href` turns a Button into a link), variant colors as CSS variables, one focus ring, `TouchTarget` for 40px coarse-pointer targets, split `variant`/`size`. Doctrine in [STYLES.md](../STYLES.md), implementation and the recorded deviation (no Headless UI, native hover and focus) in [AGENTS.md](../AGENTS.md), "Components".

## Themes

A theme is only a palette (the colors listed in [themes/_template.css](themes/_template.css), including the wordmark's `--brand-haze` and the chart series `--series-1` to `--series-6`), in light and dark modes, in `themes/<name>.css`. It may also repeat its dark values in a `[data-band="dark"]` block, which offers a header that stays dark in light mode (`AppShell band="dark"`). Without `data-theme` the default, `neutral`, applies. `neutral` is the only palette today; the apps' warm teal palette was removed. The theme picker stays hidden until a second palette exists.

| Theme | `data-theme` | Character | Source |
|---|---|---|---|
| Neutral (default) | absent or `neutral` | Neutral greys, ink accent (near black) | Reference chat image |

```html
<html data-theme="neutral" data-mode="dark" lang="en" dir="ltr">   <!-- data-mode absent = follows the system -->
```

**To add a theme:**

1. Copy [themes/_template.css](themes/_template.css) to `themes/<name>.css` and fill in every color in both modes (its comments give the full steps).
2. Import it at the top of [tokens.css](tokens.css).
3. Add a row to the table above and an option to the app's theme picker.
4. Run `node styles/themes/check.mjs` (`npm test` runs it too). For each mode block it fails the theme if:
   - the file does not have its three blocks (light, dark from the system, dark pinned), or the two dark blocks differ;
   - a color is missing or not `#rrggbb`, or `--scrim` is missing;
   - on `--bg` and on `--surface`: `--text`, `--text-muted`, the link (`--accent`), `--brand-haze`, or a state color used as text (`--success`, `--warning`, `--danger`) is under 4.5:1;
   - on `--bg` and on `--surface`: the field outline (`--border-strong`) or `--focus` is under 3:1;
   - chip text (`--accent`, `--success`, `--warning`, `--danger` over its own 12% tint) is under 4.5:1, over `--bg` and over `--surface`;
   - `--text-muted` on `--surface-2` is under 4.5:1;
   - the surface steps blend: `--surface` against `--bg` or `--surface-2` against `--surface` under 1.08:1;
   - `--border` is under 1.1:1 on `--bg` or under 1.2:1 on `--surface`;
   - the primary button fails: `--accent-contrast` on `--accent` or on `--accent-hover` under 4.5:1;
   - the danger button fails: `--surface` on `--danger` under 4.5:1;
   - a row tinted by its verdict fails: `--text`, `--text-muted` or the tone itself on that tone's 12% tint over `--surface`, under 4.5:1;
   - the chart series fail, if the theme has them: any of them under 3:1 on `--bg` or `--surface`, neighbors under 6 apart for color-blind readers (OKLab distance x100, Machado 2009 protanopia and deuteranopia; under 8 warns) or under 15 apart for everyone else. A theme without series gets a warning, and its charts fall back to the accent;
   - a `[data-band]` block differs from the dark blocks.

Rules for whoever designs a theme: a theme does not change structure (radius, spacing, typography, motion); `--success`, `--warning` and `--danger` keep their meaning; `--accent` must work both as link text and as a button background; the theme works without `dark:` in code, through the tokens only. A theme depends on no language. If a theme ever needs its own radius or font, override the token inside the theme's first block and record it here.

## Internationalization

Every app and design system built on this one supports internationalization ([STYLES.md](../STYLES.md) holds the doctrine, [AGENTS.md](../AGENTS.md) the technology). What that means for the system:

- **Three attributes on `<html>`:** `data-theme`, `data-mode`, and the pair `lang` and `dir`, set from the active locale and updated when it changes. The locale picker lists each language by its own name.
- **No text in components.** Every example reads text from a catalog through `t()`; the system ships no fixed-language text. The engine is i18next, reached only through a wrapper in two parts: [i18n/core.js](i18n/core.js) is framework-agnostic (it runs in plain Node and in any UI framework) and [i18n/react.jsx](i18n/react.jsx) is the only React-specific file, about 40 lines. [i18n/messages.js](i18n/messages.js) holds catalogs with CLDR plural forms, rich text (`<b>` bold, `<m>` technical text rendered mono and left-to-right) and an accented pseudo-locale (`en-XA`) generated from English. Components import the wrapper, never `i18next`.
- **Logical utilities only.** The layout mirrors by itself in right-to-left locales.

| Use | Never |
|---|---|
| `ps-*`, `pe-*`, `ms-*`, `me-*` | `pl-*`, `pr-*`, `ml-*`, `mr-*` |
| `start-*`, `end-*` | `left-*`, `right-*` |
| `text-start`, `text-end` | `text-left`, `text-right` |
| `border-s-*`, `border-e-*`, `rounded-s-*`, `rounded-e-*` | `border-l-*`, `border-r-*`, `rounded-l-*`, `rounded-r-*` |
| `justify-start` / `justify-end` (flex follows direction) | `float-left`, `float-right` |

- **Directional icons and motion mirror.** A back arrow, a progress direction or a wipe from the start edge flips with `rtl:`. Icons of real objects, logos and media controls do not.
- **Data is not translated.** Names, ids and enum values show as they are, with `dir="auto"` so their own direction is respected. Localization happens at presentation.
- **Formats come from the user's locale.** Numbers, compact numbers, percentages, signed changes, dates, times, currency, units and lists use `Intl`, through the `format` object of [i18n/core.js](i18n/core.js) (`number`, `compact`, `decimal`, `signed`, `signedPercent`, `percent`, `currency`, `unit`, `time`, `timestamp`, `date`, `relative`, `ago`, `list`); ordering of text uses `Intl.Collator`, through `format.compare`.
- **Expansion.** Controls size to their content; nothing that holds text has a fixed width; truncation never hides essential information. Test with the pseudo-locale (about 40% longer).
- **Test set.** English, one right-to-left locale (the examples use Arabic) and the pseudo-locale, at 390px and on a large screen.

## Technology

HTML first, script second ([STYLES.md](../STYLES.md), [AGENTS.md](../AGENTS.md)): pages render real content as HTML and use script only as an enhancement. The React examples in this folder are the enhancement layer and are client-rendered for brevity; in an app, render the content on the server or at build time and hydrate only the interactive regions. [utility-apps/html-first.html](utility-apps/html-first.html) and [utility-apps/decisions.html](utility-apps/decisions.html) are the plain-HTML references.

The system is framework-agnostic at its base: tokens are CSS variables, themes are plain CSS, and the i18n core has no UI dependency. React and Tailwind sit on top, as `AGENTS.md` defines for JavaScript frontends. [tokens.css](tokens.css) is a Tailwind v4 theme (`@theme`) that also works as plain CSS: the variable names are those of `fluffy-companion` and `dd2-companion`. On Tailwind's default scale, `p-1`=4px, `p-2`=8px, `p-3`=12px, `p-4`=16px, `p-6`=24px, `p-8`=32px: that is the system's spacing scale.

To use it: `@import "tailwindcss"; @import "<path>/styles/tokens.css";`, and apply `data-theme`, `data-mode`, `lang` and `dir` on `<html>` according to the user's choices (store the choices where the server can read them, a cookie, and render them into the HTML; `Preferences` in [common/examples.jsx](common/examples.jsx) is a form that works without script, and `useThemeAttributes` applies a change instantly when script runs). In the legacy apps, `data-theme` held the mode; here that role belongs to `data-mode`.

A grid rule that has bitten twice: a card with `overflow-hidden` inside a grid with automatic rows shrinks below its content and clips the end. Use `auto-rows-max` (or `grid-auto-rows: max-content`) on the container.

## How to add a category

Create `styles/<category>/` with `README.md` (parent style: what it is, when to use it, what it inherits from the DNA and what changes), `doctrines.md` (specific rules, each with its reason) `examples.jsx` (building blocks) and `scenarios.jsx` (whole screens that use them): real, verified code that reads its text from the catalog, sets technical text in mono and uses logical utilities. Record the sources and the differences in [DIFFERENCES.md](DIFFERENCES.md).
