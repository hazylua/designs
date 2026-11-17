# designs

hazylua's design systems, each kept as plain text so any platform can use it: the rules in markdown, the values in JSON. Nothing here depends on a framework or a programming language.

## Systems

| Folder | System | For |
|---|---|---|
| [systems/self/](systems/self) | Self | The visual and behavioral identity of hazylua's own tools. Its version is in [systems/self/VERSION](systems/self/VERSION) |

## Layout

- **A design system is one folder in [systems/](systems), complete in itself:** its specification (`STYLES.md`), its tokens, its changelog and version, its assets and its check. Start at the folder's `README.md`. Nothing in one system's folder depends on another's.
- **The root holds only what every system shares:** this file, and [AGENTS.md](AGENTS.md), the rules for working here and for adopting a system in an app.
- **A release is a git tag of the version alone:** `v12.0.1`. Every tag so far is Self's, the only system; up to `v12.0.0` its files were at the root.
