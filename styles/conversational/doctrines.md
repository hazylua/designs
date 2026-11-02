# Doctrines: conversational

Values from [tokens.css](../tokens.css). Where a rule comes from the image, the measurements are estimated and are a target, not an exact pixel. Where the image shows nothing (marked *derived*), the rule comes from [STYLES.md](../../STYLES.md). Every rule holds in every locale and in both text directions: edges are *start* and *end*, never *left* and *right*.

## Structure

- Three vertical bands: header (56px, `--bg`, bottom border and the hard `shadow-edge` cast downward), conversation (scrolls, `--surface`), message field (fixed at the bottom, `--bg`, top border and the hard `--edge-shadow-up` cast upward). Every band and the conversation use the same 16px side padding (`px-4`), so the header, the messages and the field line up on one edge. *Why:* the header and the field are bands over the page, and a band that shares the page's color is only a hairline; the `--bg` step against the white page, the border and the crisp edge make them read as separate layers.
- Header: menu button on the inline-start side (a native `<details>` disclosure when it holds content, such as Preferences on a phone, so it opens without script), centered title (18px, 600) under the wordmark `hazylua://<tool>` (12px, the link home; [brand](../brand/README.md)), with the locale or context code as a neutral mono chip, new-conversation button on the inline-end side. Icon buttons are 40px squares with `--radius-ctl`, not circles.
- Between messages, `gap-4`. Between a message and a piece attached to it, `gap-3`.
- On large screens (*derived*): the screen is a centered frame of at most 1040px. From ~1024px (`lg`) it splits into the conversation column and a 280px details aside (`grid-cols-[minmax(0,1fr)_280px]`), which carries the facts the meta lines tell on a phone; the conversation column stays a reading measure (about 710px at the frame's full width). Do not stretch the bubble or the text beyond it. A conversation list, where a screen has one, is a drawer opened from the header's menu button.

## Messages

- **User:** bubble on the inline-end side (right in LTR, left in RTL), `rounded-bubble bg-surface-2 px-3 py-2`, at most 80% of the column, 16px.
- **Assistant:** no bubble, fills the column, 16px with `leading-[1.55]`. Emphasis at 600; avoid decorative italics (italics do not exist in several scripts).
- Hierarchy comes from alignment and background, not from avatars or different colors. Skip the name and time on each message; show the time in an expandable detail if needed.
- **Direction follows the content.** Each message sets `dir="auto"`, so a message typed in another script gets its own direction regardless of the interface's. Code, URLs, ids and file paths inside a message stay left-to-right (`dir="ltr"` on their own element).
- Message text arrives as catalog text or as user/model content. Rich text such as emphasis lives inside the catalog message, as a tag the translator can move (`<b>…</b>`), never as concatenated fragments.

## Meta message

A quiet, centered line (12px, `--text-muted`) between two hairlines that says something about the conversation itself: the model and start time, a tool call and how long it took, time to first token, a branch ("Branched from message 4"), context use. It is catalog text, with every technical value in mono (`<m>`). It is not a message from either party: no bubble, no avatar. Surface the same facts as a details panel from about 1024px, where the conversation and its description sit side by side; on small screens the stream is where they live.

## Ledger card

A piece that shows cost, usage or a result tied to the answer.

- `rounded-card border border-dotted border-border-strong`, no fill of its own (it shares the background of what it sits on, so a same-color box gets a dotted border, never a flat color block), `overflow-hidden`, `p-3`, `gap-3`.
- **State edge on top:** a 4px strip (`h-1`) in one semantic color, clipped by the radius. The image uses three colors as a brand; in the system, one color per card.
- Header (16px, 600) with the source; a 13px sentence in `--text-muted`; a 1px dashed separator (`--border-strong`); a 13px ledger written as a `dl`: each label (`dt`, `--text-muted`, inline-start side, in the interface font) is joined to its value (`dd`, mono, `tabular-nums`, 600, inline-end side) by a dotted leader drawn with a pseudo-element; the total row in `font-semibold`.
- Every value is formatted for the user's locale (number grouping, decimal mark, currency symbol position, unit). A value is passed already formatted: the card never formats or concatenates.
- Optional action as an outline button (`OutlineButton`): 13px, `px-2.5 py-1`, `--radius-ctl`, a `--border` hairline on `--surface` that strengthens to `--border-strong` on hover. Never a pill, never heavy padding.
- Ledger values are mono (they are quantities); ledger labels are not (they are prose). Recurring information (cost per answer, for example) appears **once** as a card and afterwards only in the session counter. Repeating the card on every answer is redundancy; [STYLES.md](../../STYLES.md) asks for the opposite.

## Inline notice

- `rounded-card border`, the tone at 12% as background (as everywhere in the system) and a tone-colored border, `py-2.5 pe-3 ps-8`, 13px. The `tone` prop takes any of the five tones; never restyle a notice with a class. The **rail** is a rounded bar inset 12px from the inline-start edge, in the tone's full color: `--rail` (3px) on a notice, `--rail-strong` (4px) on `ErrorNotice`.
- Inset rail instead of `border-s`, because even an 8px radius turns a side border into a crescent. On small-radius surfaces (utility), use the side border.
- The sentence starts with a keyword in 600 ("Limit approaching.") and ends with a fact. No explanation of why, no jokes. Counts use plural forms from the catalog ("1 answer left" / "12 answers left"), never "answer(s)".
- A notice is information. Do not use this block for failures: use the error below.

## Session counter

- Centered, `rounded-ctl bg-surface-2 px-2 py-0.5`, 13px, `--text-muted`, icon and text. Shows a running total ("This session: 8,210 tokens"), the number in mono. Updates in place; it does not animate on every increment.

## Message field

- The composer is a real form (`action` and `method`), so a message can be sent without script; script enhances it. Its field has a label of its own (`composer.label`, visually hidden if the design wants), separate from the placeholder.
- One `--radius-card` field with `border border-border-strong` and a `--surface` background, on a `--bg` band with a hairline and `--edge-shadow-up` above; a single focus ring, on the container (`focus-within`), never a second one on the button inside it. The send button is the field's end cap, not a separate object inside it: full height, divided from the input by one `border-s` rule, sharing the field's rounded corners, so field and button read as one control. Text 16px (prevents zoom on phones), placeholder in `--text-muted`. The input is `dir="auto"`. A placeholder never replaces the accessible name.
- Send button: 48px wide with every pointer (it already exceeds the 40px touch target), `--accent` background with an `--accent-contrast` SVG arrow at 20px; when the field is empty (`:invalid`) or a message is sending it drops to `--surface-2` with a muted icon rather than fading. It is never disabled in the server HTML, so the form sends before and without script. In `neutral` it is ink (black in light, near white in dark, as in the image); in other themes it follows the accent.
- A footnote below, 12px, centered, `--text-muted`. Keep it short: one sentence.
- If the send icon is directional (an arrow pointing forward), it mirrors under `rtl:`. An up arrow does not.

## States (*derived*; the image shows none)

- **Sending:** button disabled, the icon becomes an indicator, accessible name "Sending". The text stays in the field until sending succeeds; if it fails, it stays there. No duplicate sends.
- **Answer in progress:** a "Replying…" line with dots in `--text-muted` in place of the next message, and the send button becomes "Stop" when the operation is cancellable. No invented percentage or time estimate.
- **Send or answer error:** `ErrorNotice` right under the affected message, with try again and close. Persistent, no toast, no automatic removal. The user's message stays in the conversation.
- **Empty conversation:** one guiding sentence and, at most, three suggestions as outline buttons. This differs from a history load error, which uses `ErrorNotice` with try again.
- **Loading history:** `--surface-2` blocks shaped like messages, without a continuous shimmer.

## Targets, text and accessibility

- Touch targets of at least 40px on touch screens (menu, new conversation, send, close), through `TouchTarget` where the visible control is smaller. The send button is 48px wide everywhere. The error's close glyph may be small as long as its area is 40px.
- Icons in the header and in pieces are 16px (the menu and new-conversation glyphs inside their 40px squares); the send arrow is 20px.
- Minimum contrast 4.5:1 for text; the placeholder and the footnote use `--text-muted` (≥5:1 in both themes).
- The message list is a `role="log"` region with `aria-live="polite"`, on an inner element that holds only the messages (not on `main`, which is a landmark); errors use `role="alert"`.
- Preferences (theme, mode, language) stay reachable on a phone: when the details aside is hidden, the screen still offers a path to them; no setting lives only in the aside.
- Motion: cards enter in 200ms (`animate-enter`); everything else is instant. Under reduced motion, everything drops to 1ms.

## Internationalization

- Every string, including accessible names ("Open conversations", "Send"), comes from the catalog. The header's locale tag is derived from the active locale, not written.
- Plural-sensitive text (counts of tokens, answers left, items) uses plural forms; Arabic needs up to six, so never assume `one`/`other`.
- Formats are locale-aware: grouping and decimal marks, digits, compact numbers, currency. A German interface shows "0,05 €", not "€0.05".
- Mirroring: the user's bubble, the rails, the send button, the close button and the ledger values all follow the direction. Verified in Arabic.
- Test in the pseudo-locale: buttons and chips grow and wrap; the bubble stays within 80% of the column; the field and the footnote wrap instead of clipping.
