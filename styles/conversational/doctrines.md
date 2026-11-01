# Doctrines: conversational

Values from [tokens.css](../tokens.css). Where a rule comes from the image, the measurements are estimated and are a target, not an exact pixel. Where the image shows nothing (marked *derived*), the rule comes from [STYLES.md](../../STYLES.md). Every rule holds in every locale and in both text directions: edges are *start* and *end*, never *left* and *right*.

## Structure

- Three vertical bands: header (56px, `--surface`, bottom border), conversation (scrolls, `--surface`), message field (fixed at the bottom). 16px side margin.
- Header: menu button on the inline-start side, centered title (18px, 600) with a locale or context tag as a neutral chip (`rounded-md`, 12px), new-conversation button on the inline-end side. Icon buttons are 40px.
- Between messages, `gap-4`. Between a message and a piece attached to it, `gap-3`.
- On large screens (*derived*): the conversation sits in a centered column up to 720px, a reading measure. The conversation list stops being a drawer and becomes a fixed sidebar from ~1024px. Do not stretch the bubble or the text to full width.

## Messages

- **User:** bubble on the inline-end side (right in LTR, left in RTL), `rounded-bubble bg-surface-2 px-4 py-3`, at most 80% of the column, 16px.
- **Assistant:** no bubble, fills the column, 16px with `leading-[1.55]`. Emphasis at 600; avoid decorative italics (italics do not exist in several scripts).
- Hierarchy comes from alignment and background, not from avatars or different colors. Skip the name and time on each message; show the time in an expandable detail if needed.
- **Direction follows the content.** Each message sets `dir="auto"`, so a message typed in another script gets its own direction regardless of the interface's. Code, URLs, ids and file paths inside a message stay left-to-right (`dir="ltr"` on their own element).
- Message text arrives as catalog text or as user/model content. Rich text such as emphasis lives inside the catalog message, as a tag the translator can move (`<b>…</b>`), never as concatenated fragments.

## Ledger card

A piece that shows cost, usage or a result tied to the answer.

- `rounded-card border border-border`, `--bg` background, `overflow-hidden`, `p-4`, `gap-3`.
- **State edge on top:** a 4px strip (`h-1`) in one semantic color, clipped by the radius. The image uses three colors as a brand; in the system, one color per card.
- Header (16px, 600) with the source; a 13px sentence in `--text-muted`; a 1px dashed separator (`--border-strong`); a mono 13px ledger with labels in `--text-muted` on the inline-start side and values on the inline-end side (`tabular-nums`); the total in bold.
- Every value is formatted for the user's locale (number grouping, decimal mark, currency symbol position, unit). A value is passed already formatted: the card never formats or concatenates.
- Optional action as an outline pill button (`PillButton`), 13px, `px-4 py-2`.
- Recurring information (cost per answer, for example) appears **once** as a card and afterwards only in the session counter. Repeating the card on every answer is redundancy; [STYLES.md](../../STYLES.md) asks for the opposite.

## Inline notice

- `rounded-card border`, tone background and border (`warning/10`, `warning/30`), `py-3 pe-4 ps-8`, 13px. The **rail** is a 4px rounded bar, inset 12px from the inline-start edge, in the tone's full color.
- Inset rail instead of `border-s`, because the 12px radius turns a side border into a crescent. On small-radius surfaces (utility), use the side border.
- The sentence starts with a keyword in 600 ("Limit approaching.") and ends with a fact. No explanation of why, no jokes. Counts use plural forms from the catalog ("1 answer left" / "12 answers left"), never "answer(s)".
- A notice is information. Do not use this block for failures: use the error below.

## Session pill

- Centered, `rounded-full bg-surface-2 px-3 py-1`, 13px, `--text-muted`, icon and text. Shows a running total ("This session: 1,210 tokens"). Updates in place; it does not animate on every increment.

## Message field

- Pill with `border border-border-strong`, `py-1.5 pe-1.5 ps-5`, `--surface` background; focus ring on the container (`focus-within`). Text 16px (prevents zoom on phones), placeholder in `--text-muted`. The input is `dir="auto"`. A placeholder never replaces the accessible name.
- Round 40px send button, `--accent` background and `--accent-contrast` icon, on the inline-end side, inset 6px. In `neutral` it is ink (black in light, near white in dark, as in the image); in other themes it follows the accent. Disabled (empty field or sending in progress): 40% opacity.
- A footnote below, 12px, centered, `--text-muted`. Keep it short: one sentence.
- If the send icon is directional (an arrow pointing forward), it mirrors under `rtl:`. An up arrow does not.

## States (*derived*; the image shows none)

- **Sending:** button disabled, the icon becomes an indicator, accessible name "Sending". The text stays in the field until sending succeeds; if it fails, it stays there. No duplicate sends.
- **Answer in progress:** a "Replying…" line with dots in `--text-muted` in place of the next message, and the send button becomes "Stop" when the operation is cancellable. No invented percentage or time estimate.
- **Send or answer error:** `ErrorNotice` right under the affected message, with try again and close. Persistent, no toast, no automatic removal. The user's message stays in the conversation.
- **Empty conversation:** one guiding sentence and, at most, three suggestions as outline pills. This differs from a history load error, which uses `ErrorNotice` with try again.
- **Loading history:** `--surface-2` blocks shaped like messages, without a continuous shimmer.

## Targets, text and accessibility

- Touch targets of at least 40px (menu, new conversation, send, close). The error's close glyph may be small as long as its area is 40px.
- Minimum contrast 4.5:1 for text; the placeholder and the footnote use `--text-muted` (≥5:1 in both themes).
- The message list is a `role="log"` region with `aria-live="polite"`; errors use `role="alert"`.
- Motion: cards enter in 200ms (`animate-enter`); everything else is instant. Under reduced motion, everything drops to 1ms.

## Internationalization

- Every string, including accessible names ("Open conversations", "Send"), comes from the catalog. The header's locale tag is derived from the active locale, not written.
- Plural-sensitive text (counts of tokens, answers left, items) uses plural forms; Arabic needs up to six, so never assume `one`/`other`.
- Formats are locale-aware: grouping and decimal marks, digits, compact numbers, currency. A German interface shows "0,05 €", not "€0.05".
- Mirroring: the user's bubble, the rails, the send button, the close button and the ledger values all follow the direction. Verified in Arabic.
- Test in the pseudo-locale: buttons and chips grow and wrap; the bubble stays within 80% of the column; the field and the footnote wrap instead of clipping.
