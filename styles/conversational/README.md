# Conversational

**Parent style: sleek conversational.** Chat and question-and-answer interfaces, designed phone first. Derived from the reference chat screen (phone, 390px wide) that you approved; the measurements below were estimated from that image, not from code.

## Character

Calm and roomy with light rounding, in neutral greys with ink as the only accent (the `neutral` theme). The assistant's text runs without a bubble, directly on the page; only the user's speech becomes a grey bubble. Everything that is not conversation (ledger, meta line, notice, counter) appears as a small, well-finished piece: a card with a strip of color on top, a hairline meta line, a tinted notice with a rail, a compact tag. The contrast between large prose and the small mono ledger is the screen's signature.

## Inherits from the common DNA

Everything in [README.md](../README.md), with these conversational values: body `text-prose` (16px), radii `--radius-bubble` (12px) and `--radius-card` (8px), 40px touch targets, the page on `--surface` (white in light), with `--bg` on the bands (header, message field) and `--surface-2` on the user's bubble and on the counter. The ledger card has no fill of its own: it is transparent with a dotted border, because it shares the color of what it sits on.

## Doctrines and examples

- [doctrines.md](doctrines.md): structure, pieces, states, large screens, internationalization.
- [examples.jsx](examples.jsx): ChatHeader, UserMessage, AssistantMessage, MetaMessage, LedgerCard, OutlineButton, Notice, ErrorNotice, SessionCounter and Composer.
- [scenarios.jsx](scenarios.jsx): `ChatMeta`, a chat whose stream carries meta-information about the conversation (model, tool calls, branches, context, cost), with a details panel on large screens. Real Tailwind code, verified in English, Arabic (right-to-left) and the pseudo-locale.

## When not to use

Dense tools with tables and many controls (use [utility-apps](../utility-apps/README.md)). A conversation inside a utility app may use the bubble and the field from here while the rest of the screen keeps the utility style.
