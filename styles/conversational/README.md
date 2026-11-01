# Conversational

**Parent style: sleek conversational.** Chat and question-and-answer interfaces, designed phone first. Derived from the reference chat screen (phone, 390px wide) that you approved; the measurements below were estimated from that image, not from code.

## Character

Calm, roomy and rounded, in neutral greys with ink as the only accent (the `neutral` theme). The assistant's text runs without a bubble, directly on the page; only the user's speech becomes a grey bubble. Everything that is not conversation (ledger, notice, counter) appears as a small, well-finished piece: a card with a strip of color on top, a tinted notice with a rail, a pill. The contrast between large prose and the small mono ledger is the screen's signature.

## Inherits from the common DNA

Everything in [README.md](../README.md), with these conversational values: body `text-prose` (16px), radii `--radius-bubble` (20px), `--radius-card` (12px) and pill, 40px targets, the page on `--surface` (white in light), with `--bg` on cards and `--surface-2` on the user's bubble and on pills.

## Doctrines and examples

- [doctrines.md](doctrines.md): structure, pieces, states, large screens, internationalization.
- [examples.jsx](examples.jsx): Header, UserMessage, AssistantMessage, LedgerCard, PillButton, Notice, ErrorNotice, SessionPill, Composer and an assembled screen. Real Tailwind code, verified at 390px in English, Arabic (right-to-left) and the pseudo-locale.

## When not to use

Dense tools with tables and many controls (use [utility-apps](../utility-apps/README.md)). A conversation inside a utility app may use the bubble and the field from here while the rest of the screen keeps the utility style.
