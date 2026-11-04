# Guidelines for interfaces and user experience

## Scope and application

These guidelines express this project's design preferences. The principles of communication, interaction, responsiveness, internationalization and visual language are framework- and language-agnostic: apply them when deriving rules for other systems and platforms as well.

This document is the normative source of design doctrine. Technology choices and execution instructions for agents live in [AGENTS.md](AGENTS.md).

## References and organization

- The system is versioned (`/styles/VERSION`, `/styles/CHANGELOG.md`). Every app records the version it follows in a `DESIGN_SYSTEM_VERSION` file at its root; see [AGENTS.md](AGENTS.md), "Versioning".
- Use the `/styles` folder, relative to the project root, as the primary reference for visual application by category. It organizes a parent style, examples, whole-screen scenarios and doctrines specific to the preferred style.
- Consult the relevant category and identify the parent style and its doctrines. Derive components and their variations from those references, avoiding disconnected visual decisions.
- Category references refine the principles in this document; they cannot contradict its mandatory rules. If there is a conflict, preserve those rules and flag the divergence.
- If `/styles` or a category does not exist yet, follow the guidelines in this document. Do not assume references or doctrines that are not documented.
- When applying these rules to other technologies, translate the visual and behavioral intent into the platform's native capabilities.

## Visual doctrine: sleek

- Adopt a **sleek** style: refined, compact, precise and oriented toward communication efficiency.
- Prioritize specific information that is useful for the task. Reduce visual noise, ornamentation without function and redundant content.
- Establish a clear hierarchy through typography, spacing, contrast and grouping, to support fast reading and comparison of information.
- Keep components, states and screens consistent. Equivalent elements must communicate equivalent functions.

## Visual language and accents

- **Never use skeuomorphism**: do not imitate physical materials or objects through textures, embossing, reflections or realistic controls.
- Do not confuse this restriction with adherence to pure flat design. Discreet accents, well-resolved borders, subtle shadows, contained depth and finishing details that improve hierarchy and the perception of interaction are welcome.
- Use [the Tailwind CSS website](https://tailwindcss.com/) as a complementary visual reference for this balance between sobriety and visual accents, regardless of the technology used. Do not copy it literally or let this reference override the doctrines in `/styles` or the mandatory rules of this document.
- Avoid excessive gradients. When used, they must be occasional, discreet and must not harm legibility.
- Soft pulses and glows are desirable accents when used sparingly and with purpose. They must not compete with the content, distract continuously or suggest activity that does not exist.
- **Glow is an opt-in flair, off by default.** A glow is a soft, colored halo around a box (tone: accent, success, warning or danger). It is separate from shadows, which stay hard, and it never replaces a border. Offer it as an option for when a screen wants more flair; use it on a few key elements, never on everything.
- **A box the same color as what it sits on gets a dotted border.** When a card, panel or field has no fill of its own (or shares the background color), delimit it with a dotted border instead of a solid hairline. A box that differs in color from its surroundings uses the solid hairline.
- **Text is never just sitting there.** Give it hierarchy and accent: a muted, small label over a heavy value; state-bearing values in their tone color; leaders (dotted rules) from a label to its value in ledgers and key-value lists; meters with a caption row; emphasis by weight rather than size. Avoid a flat run of same-weight text.
- **Things on one line share a vertical center.** Dots, icons, chips and text align on the middle of the line (flex centering, `line-height: 1`), figures align by tabular numerals, and text of different sizes aligns on its baseline. Misaligned marks and labels are a defect.
- **Shadows are hard.** A shadow has no blur: a crisp, semi-transparent offset along the block axis, such as the bottom edge of a header. Never use a diffuse or blurred drop shadow. Use shadows only on bands that sit over content and on layers that float; everything else is delimited by a border and by a step in surface color.
- **A band never blends into the content beside it.** A header, footer or message field is visibly a different surface from the page it frames (a distinct surface step, a border and a hard edge shadow), not only a hairline on the same color. Each band casts its edge shadow toward the content: a header downward, a footer or a message field at the bottom of the screen upward.
- **Light rounding, light padding, quiet borders.** Corners use small radii; full rounding (pills) is only for tiny elements such as chips and status dots, never for buttons, fields or cards. Controls take compact padding. A secondary control's border sits close to its background in contrast, and strengthens only on hover or focus; a text-field outline is the exception and stays clearly visible.

## Branding

- **Every app carries the owner's wordmark: `hazylua://` followed by the tool's name**, in the header (or the equivalent place of a non-web interface). The handle is written as a protocol, as `https://` starts an address, so that any tool's name fits after it and the tool reads as part of "hazylua's stuff".
- **"lua" is the accent color of the theme in use**; "hazy" and "://" are a neutral gray; the tool name takes the text color. The deep purple (`#6D28D9`) is only the fallback for when the wordmark is shown outside an app, with no theme to follow. Never fix the color of "lua" inside an app.
- The wordmark is set in **Ubuntu** (open source), medium weight, on a transparent background. It is the one place the interface leaves its own typeface and the monospace rule: it is a name, not technical text.
- It is **text, not an image**, so it stays editable, accessible and themeable. It is never translated, never mirrored in right-to-left locales, never set in mono and never broken across lines.
- Details, files and markup are in `/styles/brand`.

## Icons

- **Never use Unicode characters as icons** (triangles, arrows, crosses, hamburgers, bullets, check marks). Use an SVG icon, or no icon at all. An icon stands for data or an action; if it only decorates, leave it out.
- Icons are inline SVG that take the text color (`currentColor`), a 2px round stroke, and the size of the text they sit with (10px beside small data, 16px in controls, 20px for primary glyphs such as send). They are decorative (`aria-hidden`) unless they stand alone, and then they carry a name from the catalog.
- Directional icons mirror in right-to-left locales; icons of objects, logos and vertical arrows do not.
- Icons never carry state by color alone: pair them with text or a sign.

## Technical text

- **Technical text is always set in a monospaced typeface**, in every component and language: numbers and quantities, identifiers, file paths, hosts and URLs, versions, hashes, timestamps, tickers, codes (including locale and theme codes), commands, and log lines. Prose, names and labels are never monospaced.
- Technical text is left-to-right and uses tabular figures, even inside a right-to-left sentence. Numeric columns align to the inline-end side.
- Mark technical text in the message catalog (a tag the translator can move), so a translated sentence still sets its values in monospace.

## Motion and interaction feedback

- Use the minimum amount of animation necessary. Prefer immediate responses to decorative transitions.
- **Pulses mark live state.** A status dot (live, connecting, reconnecting) has a soft pulsing halo whose pace matches the state: slow and calm when live, quicker while connecting, quickest when reconnecting. The word beside it always says the state.
- **A waving pulse marks loading.** While content is loading, a soft highlight may wave along text or along a border. It is available as an option for both, runs only while the loading is real, and stops when it ends.
- Pulses, waves and glows stop under the platform's reduced-motion preference, and nothing depends on them to be understood.
- When there is animation, it must be fast, efficient and communicate mainly the interface's responsiveness to the user's action or a change of state.
- Avoid long transitions, sequences that delay tasks and continuous motion without a clear function.
- Soft pulses and glows are a possibility, not an obligation. Reserve them for highlights or relevant states.
- Respect the platform's reduced-motion preferences, such as `prefers-reduced-motion` on the web. No information may depend exclusively on animation.

## Request states and error communication

- Every request must have an explicit state in the application and corresponding visible feedback when it affects the experience. The user must never be left in the dark about what is happening.
- Model, as applicable: initial state, loading or submitting, success, empty result and error. Distinguish the absence of data from a failure to load it.
- Show feedback next to the action or the affected region. For background updates, prefer discreet indicators that preserve usable content.
- During pending operations, make clear what is being processed and prevent duplicate submissions. Do not block the whole screen if only one region or action needs to wait.
- For long operations, show progress when it is measurable; otherwise, indicate activity without inventing percentages or estimates.
- **Do not communicate errors through toasts.** Show them persistently on screen, in a contextual message, error block or appropriate banner.
- Every error message must offer an explicit option to close it. Do not remove it automatically after a period of time.
- Closing a message only dismisses its display: it does not turn the operation into a success and does not erase filled-in data. A new failure must be able to produce a new message.
- Explain what failed in clear language and, when possible, offer a recovery path, such as retrying or correcting a field. Preserve inputs and context whenever possible.
- Make sure the final state of the operation is perceivable. Do not rely only on color, animation or transient notifications to communicate important results.

## Density and responsiveness

- Build **compact and responsive** screens, useful on both small and large screens.
- Compactness means good information density and little wasted space, not illegible text, cramped controls or the absence of hierarchy.
- On large screens, use the space for comparison, context and efficient task execution; avoid simply scaling up a phone composition.
- On small screens, prioritize critical information, quick lookups and essential actions. Recognize that dense or complex tasks will naturally be less efficient in that format.
- Reorganize and progressively reveal secondary information when necessary, without silently removing indispensable information or essential paths of action.
- Avoid horizontal page scroll. When a dense structure, such as a table, genuinely requires it, contain it in the appropriate region and make it understandable.
- Preserve legibility, contrast, keyboard navigation, visible focus and adequate interaction areas. The preference for compact interfaces does not justify compromising accessibility.

## Data and decisions

When a screen exists to help someone decide from numbers, it says what the numbers mean, how far to trust them and what to do next. These rules apply when a screen shows the piece they name.

- **A verdict has one tone.** A row or item that carries a verdict says it in words, and its tint, its mark, its word and its difference from the threshold all take that one tone, so they cannot disagree. Everything else on the row stays neutral. A narrow layout moves the word; it never removes it, because color is never alone.
- **A control that changes a decision shows its consequence.** Beside it: the exact current value, the recommended value marked on the control, one step back to that value, and the result of the current choice.
- **An estimate looks like one.** It carries a sign in its value (a tilde, read aloud as "about") and words around it that say it is directional. It never shows more digits than it has. A forecast is a dashed line. Do not round an estimate into looking measured, and do not present a guess as a total.
- **Say how far to trust a result.** Where the answer depends on incomplete data or on a few inputs, show that as a figure of its own, with the reason one click away. Hover is not enough: it does not exist on touch and it hides from the keyboard.
- **Say where data came from and how old it is.** Polled data shows its source and its age, and the age keeps counting while nothing arrives. When a refresh fails, the last good values stay on screen, visibly stale, with a persistent message and a retry.
- **An empty figure leads somewhere.** A tile with no value keeps its place, says so in a word, and states the next step.
- **A trend sits beside its number.** A sparkline is a hint; the number is the data. Time runs in the reading direction, so time axes mirror in right-to-left locales, and text on them never flips.
- **A chart says what it plots.** A caption states what a point means and when it was taken. If the story is one number, show the number instead. There is one value axis, never two. Missing data breaks the line; it is never drawn through.
- **Series colors are identity, not state.** They are their own palette, separate from the state tones, and avoid the hues that mean state. A series takes a state tone only when the series itself means good or bad. A color stays with its entity whatever the filter; past the palette's size, fold into "other" or split into small charts, and never generate another hue.
- **Every value is reachable without pointing at it.** A chart has a table twin one click away, its tooltip also works from the keyboard, and the tooltip never holds a value found nowhere else. A chart is markup the server can draw, so it works without script; a library that needs script goes in a working area.
- **State the order and the scope in words.** A sorted table says how it is sorted, and its headers are links. A range or filter sits in one row above everything it scopes. Grouped rows name the group, count it and summarize it, so the table can be read closed.
- **A what-if shows the comparison.** Before, after, the gain and the change, updated with each toggle. Rows left out stay readable.
- **A limit says how close you are.** A count against a limit uses the same thresholds as any load, and over the limit it says by how much, in words.
- **Output is taken away whole.** Generated text selects as a whole with one click; a Copy button reports its result in its own label and is absent where it cannot work.
- **Views have addresses.** The views of a tool are links in its top band, so each can be shared and opened in a new tab.
- **Narrow screens shorten, they do not hide meaning.** Shorter labels are separate messages in the catalog, not truncated words. A narrow table drops secondary columns first, and names drop a prefix that a group row already shows.
- A band may stay dark in light mode as a theme option, because it makes the surface step unmistakable; everything inside it reads the dark values.

## Component conventions (after Catalyst)

The structure of components follows [Tailwind Catalyst](https://catalyst.tailwindui.com), Tailwind Labs' component kit: its conventions, not its look. The look stays this document's (hard shadows, light rounding, mono technical text, tokens). The conventions apply to any component model, in any framework or none; [AGENTS.md](AGENTS.md) names the pieces that implement them.

- **One element per component.** A component renders one main element and is named after what it is. A piece made of several parts is several components that the caller composes, not one component with a property for each part.
- **Composition over configuration.** A field is a field container holding a label, a description, a control and an error message as children, not a control with `label`, `help` and `error` properties. Properties exist for variations of the component itself (variant, size, tone), not for content that could be a child.
- **Parts declare their role; parents do the spacing.** Each part marks its role with a slot (`control`, `label`, `description`, `error`, `legend`, `icon`). The parent spaces its children by slot, and children carry no outer margins of their own, so a part moves between parents without bringing spacing with it.
- **The caller places, the component styles.** Every component accepts a class from its caller and applies it last, on its outermost element, so it wins. That class is for layout only: placement, width, margins, grid position. A different look is a variant of the component, never a class override.
- **One link seam.** All navigation goes through a single link component that renders an ordinary anchor; an app connects its router there and nowhere else. A button given a destination (`href`) becomes a link with the button's look, so the element always matches what happens: going somewhere is a link, acting is a button.
- **Variant colors are variables.** A variant only sets a few color variables (background, text, border, hover); one shared structure consumes them. Adding a variant adds a set of values, never a second structure.
- **Variant and size are separate axes.** The variant says what a control is (for a button: primary, secondary, danger, ghost, link, icon); the size says how big it is. At a given size every variant has the same height: a variant without a visible border keeps a transparent one, so neighbors line up.
- **One focus ring.** Every focusable element shows the same ring (2px, the focus color, offset 2px), defined once and reused. A control made of parts (a message field with its send button) shows the ring on the whole.
- **Touch targets do not change the look.** With a coarse pointer every interactive element offers at least 40×40px through an invisible hit area that extends beyond its visible box, so compact controls stay compact and a finger still hits them. With a fine pointer, row controls are at least 28px tall.
- **A closed tone vocabulary.** State and emphasis use five tones and no others: `neutral`, `accent`, `success`, `warning`, `danger`, with the same names in every component (chips, rails, meters, notices, cards, deltas) and in data. No synonyms such as "active", "muted" or "info".
- **Glow is a tone.** A glow is requested by naming one of the tones (or none), never switched on as a yes/no, so its color always says something.
- **State lives in attributes; hover and focus need no script.** Hover and focus are the platform's native states (CSS pseudo-classes on the web). Application state is written in standard attributes (current, invalid, disabled, tone) that the styles read, so a page rendered without script shows every state correctly.

## HTML first, script second

- **If something can be served as a plain HTML page without scripting, serve it that way.** Content, navigation, tables, filters, forms, disclosure and preferences are HTML and CSS. Script is an enhancement layer on top: live updates, richer interaction, instant feedback.
- **A user can always browse with scripting disabled and lose little.** Content is in the first HTML response, in the right language and direction, with a real heading structure. Links are links and forms are forms (a working `action` and `method`); script improves them, it does not replace them. Prefer native elements (`details`, `dialog`, anchors, form controls) and CSS over script.
- **Preferences work without script too.** Theme, mode and language are chosen with ordinary forms, stored where the server can read them (a cookie), and written into the HTML it sends; "system" mode is resolved by CSS (`prefers-color-scheme`).
- **When a feature truly needs script** (a live stream, an editor, a chart from a script library), only that region is affected, never the page. In the container that would hold the feature, show a centered, persistent message such as "Sorry, but JavaScript is needed for this functionality." The container is marked as the functionality's working area with a hatched background image, and the rest of the page keeps working. The message is localized text from the catalog, rendered into the HTML by the server or at build time, because script is not there to translate it.
- The message is informational, not an error: it is not a toast and has no close button, because nothing failed that the user could dismiss or retry; it disappears only when the feature runs. Never blank the page, block content behind script, or leave an empty container with no explanation.
- Enhancing a page must not move what is already there and must not remove a function that worked without script.

## Internationalization

- **Every application and every design system must support internationalization from the start.** It is not a later add-on. English is the source language, not an assumption about the user.
- **No user-visible text is hard-coded** in a component, style or asset. All text comes from a message catalog, addressed by identifier, with named placeholders. A message catalog is a set of per-language files that map stable identifiers to message text: the code says *which* message to show, and each language's catalog says *what it reads*. This includes labels, errors, status text, placeholders, tooltips, accessible names and alternative text.
- Never build a sentence by concatenating fragments. Handle plurals, gender and ordinals through the catalog's rules, using CLDR plural categories (for example ICU MessageFormat, i18next plural forms or the platform's equivalent), because word order and grammar differ between languages.
- Format dates, times, numbers, currency, units, lists and relative time with the platform's locale-aware facilities (`Intl` on the web), using the user's locale. Never hard-code separators, symbol positions, date order or measurement units.
- The locale is selectable by the user and defaults to the platform's preference. Declare the document language and direction (`lang` and `dir` on the web), persist the choice, and apply a change without losing data the user has entered.
- Layouts must tolerate text expansion and different scripts: no fixed widths on containers that hold text, no essential information truncated without a way to read it in full, and line height and font fallbacks that cover non-Latin scripts. Design for at least 40% longer text than English.
- Support right-to-left languages. Use logical properties (start and end, inline and block) instead of physical ones (left and right). Mirror directional layout and icons that imply direction, such as back arrows and progress. Do not mirror icons of real objects, logos or media-control conventions. Isolate user-generated and mixed-direction text.
- Do not put text in images or graphics, and avoid idioms, puns and abbreviations that do not translate. Keep identifiers, enum values and API codes stable: localize at presentation, never in data.
- A design system ships no fixed-language text of its own. Its components accept localized content, and its tokens and themes make no language-specific assumptions.
- Test at least two locales, one of them right-to-left, and a pseudo-locale with expanded text, before concluding.

## Verification before concluding

- Does the interface follow the category and parent style in `/styles`, when available, without contradicting the mandatory rules of this document?
- Do components follow the conventions: one element each, composed from parts, spacing set by the parent with no margins on children, the caller's class used for layout only, every navigation through the one link seam, a single focus ring, at least 40px touch targets on coarse pointers, equal heights across variants, and only the five tones?
- Is the necessary information easy to find and understand, without unnecessary noise?
- Do all relevant requests have progress and result feedback, including failure and empty result when applicable?
- Do errors remain visible until explicitly closed, without using toasts?
- Is the composition compact and does it work on small and large screens, with priorities appropriate to each?
- Do the visual accents avoid skeuomorphism and excess gradients, with hard shadows only, and does every band read as a different surface from its content?
- Are corners lightly rounded, controls compactly padded, and secondary control borders quiet?
- Is all technical text monospaced?
- Does the header carry the `hazylua://` wordmark with the tool's name, with "lua" in the theme's accent, as text?
- Are there no Unicode icon-characters (only SVG icons or none), and do marks and text on a line share one vertical center?
- Where the screen helps someone decide: does each verdict have one tone and a word, does every estimate look like one, is the source and age of the data stated, does an empty figure give a next step, and is every value in a chart reachable without hovering?
- Does every same-color box use a dotted border, does text have hierarchy and accent, and do live and loading states pulse or wave only while real, with reduced motion respected?
- Does the page work with scripting disabled (content, navigation, forms, preferences), and does every script-only region show the localized "JavaScript is needed" message in its hatched working area?
- Are animations minimal, fast, functional and compatible with reduced motion?
- Is all text served from a message catalog, with locale-aware formatting, logical (not physical) layout properties, room for text expansion, and a right-to-left locale and a pseudo-locale checked?
