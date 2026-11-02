# Utility apps

**Parent style: sleek utility.** Working tools (managers, dashboards, meters, tables, forms) where the user compares, decides and acts fast. Derived from `fluffy-companion` (Tauri + React) and `dd2-companion` (a React page served by a plugin).

## Character

Quiet and dense. Flat surfaces separated by 1px borders and distinct surface steps, 4px radius, 14px text, and the theme's accent (ink in `neutral`) used only where there is interaction. Information is the decoration: numbers in mono, state chips, a strip of color where something needs attention.

## Inherits from the common DNA

Everything in [README.md](../README.md). The utility values apply here: `--radius-ctl` (4px) on controls and cards, `text-body` (14px) for body text, pills only for chips and counters.

## Doctrines and examples

- [doctrines.md](doctrines.md): structure, components, states, responsiveness, internationalization.
- [examples.jsx](examples.jsx): Button, Notice, ErrorBlock, Connection, DataCard, NavItem, Empty, AppShell; the shared pieces are in [../common/examples.jsx](../common/examples.jsx): the helpers `cx`, `focusRing`, `control`, `TONES`, `loadTone` and `useThemeAttributes`, and the components `TouchTarget`, `Link`, `Brand`, `Icon`, `Mono`, `Heading`, `Subheading`, the field family (`Field`, `Label`, `Description`, `ErrorMessage`, `Fieldset`, `Legend`, `Input`, `Select`, `Textarea`), `Chip`, `Delta`, `Stat`, `Meter`, `Panel`, `Table`, `Segmented` and `Preferences`.
- [html-first.html](html-first.html): the plain-HTML reference (no framework, no build): server-style table, GET filter, preferences form, `details`, and a live region with the script-required message in its hatched working area.
- [scenarios.jsx](scenarios.jsx): whole screens: a live WebSocket telemetry view, a DevOps dashboard, an infra dashboard and a stock exchange view. [live-socket.js](live-socket.js) is the framework-agnostic socket they use. Real Tailwind code, verified in English, Arabic (right-to-left) and the pseudo-locale.

## When not to use

Conversation screens (use [conversational](../conversational/README.md)). Dense charts and metric dashboards have no category yet.
