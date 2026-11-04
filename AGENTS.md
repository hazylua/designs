# Instructions for agents

## Versioning

- The design system is versioned with [semantic versioning](https://semver.org): the version is in `/styles/VERSION` (repeated as `--ds-version` in `/styles/tokens.css`), every change is described in `/styles/CHANGELOG.md`, and every release is a git tag (`v3.0.0`).
- **Every app and every design system derived from this one records the last design-system version it follows in a file named `DESIGN_SYSTEM_VERSION` at its root.** The file holds one line, `MAJOR.MINOR.PATCH` (lines starting with `#` are comments). Create it when an app first adopts the system, and keep it true.
- **Before working on an interface in an app, read its `DESIGN_SYSTEM_VERSION` and run `node styles/check-version.mjs <app-folder>`.** It prints every changelog entry newer than the recorded version. Apply each item under **Breaking** (each ends with "Do: …"), take what is useful from **Added**, then write the new version into the file. Never write a version into the file that you have not fully applied. If the file is missing, audit the app against the current system first, then create it.
- **When changing `/styles`, change the version.** Breaking change (a rename, a removed or changed token, component or theme, a new rule that forbids what apps did): bump MAJOR. Something that only adds: bump MINOR. A fix or a documentation change: bump PATCH. In the same change, update `VERSION`, `--ds-version` in `tokens.css` and the top of `CHANGELOG.md` (with a "Do:" for every breaking item), run `node styles/check-version.mjs` (it fails if the three disagree), republish the design-system artifact with the same version, and tag the commit.
- Apps pin a version by tag. To see what changed between two versions: `git diff v2.1.0 v3.0.0 -- styles`.

## Before working on interfaces

- **Before creating or modifying any interface, read [STYLES.md](STYLES.md) in full and consult the references for the relevant category in `/styles`, relative to the project root.** Do not assume these documents were loaded automatically.
- `STYLES.md` is the normative source of design and user-experience principles, agnostic to frameworks and languages. Keep the doctrine in that document, without duplicating it here.
- `/styles` is the primary reference for the parent styles, examples and doctrines specific to each category. These references refine the principles of `STYLES.md` without contradicting its mandatory rules.
- Each category holds whole-screen scenarios (`scenarios.jsx`). When building a screen that resembles one (live data over a socket, a chat with meta-information, a DevOps or infra dashboard, a market view, a decision over dense numbers), start from that scenario and adapt it.
- If `/styles` or the relevant category does not exist, follow `STYLES.md`. Do not invent missing references.
- Before concluding, apply the verification section of `STYLES.md` to the implemented interface.
- **Before concluding any change to this repository, run `npm test` at the root and fix what it reports.** It runs every check in plain Node with no dependencies: key and plural parity across the catalogs, matching placeholders and `<m>` tags per key, every key a component uses exists and tagged messages go through `rich()`, no physical utilities, no Unicode icons, no `text-white`/`bg-white`/`black` utilities or hard-coded hex colors in JSX, tone names limited to `TONES`, the theme contrast check (`styles/themes/check.mjs`) and the version check (`styles/check-version.mjs`).

## Branding

- **Every app shows the `hazylua://<tool name>` wordmark in its header.** `STYLES.md` ("Branding") holds the doctrine; `/styles/brand` holds the assets and rules. In HTML use the `.brand` markup from `/styles/brand/README.md` (plain HTML and CSS, no script, no image); in React use `Brand` from `/styles/common/examples.jsx`; for a standalone file use `/styles/brand/hazylua-logo.svg` (editable `<text>`).
- "lua" is `var(--accent)` (the theme's accent), "hazy" and "://" are `var(--brand-haze)`, the tool name is `var(--text)`. Never hard-code these colors or the deep purple `#6D28D9` in an app; that purple is only the standalone file's fallback.
- The typeface is Ubuntu (open source), weight 500, through the `--font-brand` token. Self-host the font with the app; do not link a third-party font host.
- The tool name is a proper name passed in as data. It is not catalog text and is not translated; the wordmark is always left-to-right.

## Language

- Write everything in English: code, comments, identifiers, documentation, commit messages and the files in this repository, including file and folder names.
- English is the source language of user-facing text, held in the message catalog. Other languages are translations of it.

## Internationalization

- **Every app and every design system must support internationalization.** `STYLES.md` holds the doctrine; this section holds the technology choices.
- Do not write user-visible text inline. Put it in the message catalog and refer to it by identifier, with named placeholders and plural rules. Include accessible names, placeholders, titles and alternative text.
- For JavaScript frontends, use **i18next** as the message engine. Its core is framework-agnostic, so reach it only through a thin local wrapper: the framework-independent logic lives in a plain module and the framework binding is one small file. The reference implementation is in `/styles/i18n` (`core.js` and `react.jsx`). Components import the wrapper, never `i18next`. Do not write your own message engine; write only the binding.
- Icons are inline SVG with path data kept in a plain module (`/styles/common/icons.js`), rendered with `currentColor`. Never a Unicode character as an icon.
- Set technical text (ids, hosts, paths, numbers, times, codes) in monospace, always left-to-right. In catalog messages mark it with the `<m>…</m>` tag, which the wrapper renders as mono; the tag stays inside the message so a translator can move it.
- Plural forms use CLDR categories as i18next key suffixes (`key_one`, `key_other`, and for languages such as Arabic `key_zero`, `key_two`, `key_few`, `key_many`). Never assume two forms.
- Use `Intl` for dates, numbers, currency, units, lists and relative time, with the user's locale and never a fixed one.
- Set `lang` and `dir` on `<html>` from the active locale, and update them when the locale changes.
- With Tailwind, use logical utilities and never physical ones: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s-*`, `border-e-*`, `rounded-s-*`, `rounded-e-*`. Do not use `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`, `border-l-*` or `border-r-*`. Use the `rtl:` variant only to mirror directional icons.
- For other languages and platforms, preserve the principles of `STYLES.md` and use the platform's native internationalization facilities.
- Keep the source language and at least one right-to-left locale in the catalogs, plus a pseudo-locale (expanded, accented text), so layouts can be tested.

## Framework-agnostic by default

- When implementing anything, prefer framework-agnostic options: standards (the web platform, CSS, `Intl`, CLDR, plain JSON) over framework features, and libraries with a framework-independent core and thin adapters over libraries tied to one framework.
- Keep logic, state, formatting, data access and internationalization in plain modules that import no UI framework. Put the framework in a thin layer at the edge (components, hooks, bindings), so replacing it rewrites that layer and nothing under it.
- Design assets follow the same rule: tokens are CSS variables, not a framework's theme objects.
- If a framework-specific option is clearly better, use it and record why next to the choice.

## HTML first, script second

- **Directive:** if a page, view or function can be served with plain HTML and no scripting, serve it that way. A user must be able to browse with scripting disabled without losing much. `STYLES.md` holds the doctrine; this section holds the technology choices.
- Send real content in the first HTML response: server-rendered or pre-rendered at build time, in the user's locale, with `lang`, `dir`, `data-theme` and `data-mode` already set. The message catalog is used on the server or at build time, so text does not depend on script.
- Use native elements before script: links, forms with a working `action` and `method`, `details`, `dialog`, `popover` with `popovertarget`, CSS for state (`:target`, `:has`, `:focus-within`, `prefers-color-scheme`). A form works without script and script enhances it (for example with `fetch`); it does not replace it.
- Theme, mode and language pickers are forms that set a cookie the server reads. Script may apply the choice instantly, but the choice must not require it.
- Where a function truly needs script, render this, localized and from the catalog, inside the container that would hold the function: `<noscript>` with a centered `role="note"` message ("Sorry, but JavaScript is needed for this functionality.") over the `work-area` hatched background (see `/styles/tokens.css` and `/styles/utility-apps/html-first.html`). Only that region is affected; the rest of the page still works.
- Test every screen with scripting disabled before concluding.

## Implementing JavaScript frontends

- For every JavaScript frontend, use **React** and **Tailwind CSS** for styling.
- React is the enhancement layer, not the foundation: render the screen's content to HTML on the server or at build time and hydrate only the interactive regions. A client-only React screen is acceptable only where the whole screen needs script (a live view, an editor), and then the page shell, navigation and the script-required notice are still plain HTML. Tailwind is build-time CSS and costs nothing without script.
- React is the UI layer; the section above governs everything beneath it. This technology choice is specific to JavaScript frontends. When deriving rules for other languages or platforms, preserve the principles of `STYLES.md` and use the appropriate native capabilities, without imposing React or Tailwind outside that context.

## Charts

- **Draw charts as plain SVG from `/styles/common/chart.js`**, which has no framework and no DOM, so the server or the build can draw them and they work with scripting disabled. Script adds only the crosshair and the tooltip. This is the framework-agnostic choice, and it is why there is no chart library; if a chart truly needs one (a map, a zoomable scatter), put it in a `work-area` and record why next to the choice.
- Series color comes from `data-series` (`1` to `6`, read from `--series-1` to `--series-6` in the theme, or a state tone when the series itself means good or bad). Keep the number with the entity, not with its position in the list. `node styles/themes/check.mjs` validates a palette's contrast and its color-blind separation; never pick a series color by eye.
- Before building a chart, read "Data and decisions" in `STYLES.md` and the section of the same name in `/styles/utility-apps/doctrines.md`.

## Components

- **Components follow the conventions in `STYLES.md` ("Component conventions (after Catalyst)").** That section holds the doctrine; this one holds the implementation. Adopt [Catalyst](https://catalyst.tailwindui.com)'s structure, not its look.
- The shared pieces are in `/styles/common/examples.jsx`. Use them instead of writing new ones:
  - `cx(...classes)` joins class names, skipping falsy values. It has no dependency; do not add `clsx` or `tailwind-merge`.
  - `focusRing` is the only focus-ring string (`focus-visible:` outline, 2px, `--focus`, offset 2px). Never write another.
  - `control` is the base of every interactive element: cursor, transition, the disabled state, and hover written as `enabled:hover:` so a disabled control does not react.
  - `TouchTarget` is an `aria-hidden` span centered on its control and sized `max(100%, 2.5rem)`, shown only under `pointer-coarse:`. Put it inside every button and link-like control that can be smaller than 40px.
  - `Link` renders a plain `<a>` and is the one routing seam: connect the app's router there and nowhere else.
  - `TONES` (`neutral`, `accent`, `success`, `warning`, `danger`) and `loadTone(ratio)`, which maps a load ratio to a tone. Tone props accept only these names; `glow` is a tone string or empty, never a boolean, and reaches the CSS as `data-glow`.
  - `Heading` and `Subheading`, with a `level` prop for the heading element.
  - The field family: `Field`, `Label`, `Description`, `ErrorMessage`, `Fieldset`, `Legend`, `Input`, `Select`, `Textarea`, and the controls `Slider`, `Switch`, `Upload`. Each part sets `data-slot` (`control`, `label`, `description`, `error`, `legend`, `icon`, `slider`, `upload`, `switch`); the `[data-slot]` rules in `/styles/tokens.css` space the children from the parent, and no part carries a margin.
  - For decisions: `Spark`, `Trend`, `Chart`, `SeriesKey`, `Dot`, `Estimate`, `Help`, `Counter`, `Output`, `Compact`, and the navigation `Tabs`, `Tab`, `SegmentedLinks`. `Table` also takes `caption`, `sort`, `rowProps` and `groups`, and its columns take `short`, `secondary`, `sortHref` and `onSort`. `useEnhanced()` is false in the server's HTML and true once script runs.
  - In `/styles/utility-apps/examples.jsx`: `CopyButton`, `Freshness`, `VersionChip`, `Drawer`, `Release`; `AppShell` takes `badge`, `tabs` and `band`.
- **Signature of a component.** Pull out the component's own props, spread the rest onto its one element with `...props`, and merge classes with `cx(base, variant, size, className)`, the caller's `className` last, on the outermost element. `className` is for layout; a new look is a new variant.
- **`href` switches the element.** A component that can navigate renders `Link` with the same classes when `href` has a value (`props.href != null`, Catalyst's `'href' in props` made safe for a conditional `href={undefined}`); otherwise it renders a `<button type="button">`.
- **Variant colors are CSS-variable maps.** As in Catalyst, a variant sets arbitrary properties (for example `[--btn-bg:var(--accent)] [--btn-fg:var(--accent-contrast)]`) and one shared class string reads them. `Button` takes `variant` (`primary`, `secondary`, `danger`, `ghost`, `link`, `icon`) and `size` (`sm`, `md`); every variant has a border (transparent where it is not visible), so all of them are `--control-h` (28px) tall, and `sm` is never under 28px.
- **Recorded deviation from Catalyst.** Catalyst styles hover, focus and active through the `data-hover`, `data-focus` and `data-active` attributes that Headless UI sets with script. "HTML first, script second" forbids depending on that, so here hover and focus stay native pseudo-classes (`hover:`, `enabled:hover:`, `focus-visible:`, `focus-within:`), and application state uses standard attributes the server can render: `aria-current`, `aria-invalid`, `disabled` or `data-disabled`, `data-tone`, `data-glow`. There is no Headless UI dependency: menus, dialogs, popovers and disclosure use native `dialog`, `popover`, `details` and form controls.
