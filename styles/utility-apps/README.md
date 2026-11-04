# Utility apps

**Parent style: sleek utility.** Working tools (managers, dashboards, meters, tables, forms, charts) where the user compares, decides and acts fast. Derived from `fluffy-companion` (Tauri + React) and `dd2-companion` (a React page served by a plugin).

## Character

Quiet and dense. Flat surfaces separated by 1px borders and distinct surface steps, 4px radius, 14px text, and the theme's accent (ink in `neutral`) used only where there is interaction. Information is the decoration: numbers in mono, state chips, a strip of color where something needs attention.

## Inherits from the common DNA

Everything in [README.md](../README.md). The utility values apply here: `--radius-ctl` (4px) on controls and cards, `text-body` (14px) for body text, pills only for chips and counters.

## Doctrines and examples

- [doctrines.md](doctrines.md): structure, components, states, responsiveness, internationalization.
- [examples.jsx](examples.jsx): Button, Notice, ErrorBlock, Connection, DataCard, NavItem, Empty, CopyButton, Freshness, VersionChip, Drawer, Release, AppShell; the shared pieces are in [../common/examples.jsx](../common/examples.jsx): the helpers `cx`, `focusRing`, `control`, `TONES`, `loadTone`, `useEnhanced` and `useThemeAttributes`, and the components `TouchTarget`, `Link`, `Compact`, `Brand`, `Icon`, `Mono`, `Heading`, `Subheading`, the field family (`Field`, `Label`, `Description`, `ErrorMessage`, `Fieldset`, `Legend`, `Input`, `Select`, `Textarea`, `Slider`, `Switch`, `Upload`), `Chip`, `Delta`, `Stat`, `Meter`, `Panel`, `Table`, `Dot`, `Spark`, `Trend`, `Chart`, `SeriesKey`, `Estimate`, `Help`, `Counter`, `Output`, `Tabs`, `Tab`, `SegmentedLinks`, `Segmented` and `Preferences`. Chart geometry is in [../common/chart.js](../common/chart.js), with no framework and no DOM.
- [html-first.html](html-first.html): the plain-HTML reference (no framework, no build): server-style table, GET filter, preferences form, `details`, and a live region with the script-required message in its hatched working area.
- [decisions.html](decisions.html): the same kind of reference for "Data and decisions": server-drawn sparklines and a chart with its table twin, verdict rows, sort links, groups that collapse through a checkbox, a threshold form, switches, an upload, tabs and a release-notes drawer, on a page with no script at all.
- [scenarios.jsx](scenarios.jsx): whole screens: a live WebSocket telemetry view, a DevOps dashboard, an infra dashboard, a stock exchange view and a rightsizing tool (a decision over dense numbers). [live-socket.js](live-socket.js) is the framework-agnostic socket they use. Real Tailwind code, verified in English, Arabic (right-to-left) and the pseudo-locale.

## When not to use

Conversation screens (use [conversational](../conversational/README.md)).
