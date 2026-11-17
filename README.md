# designs

hazylua's design systems, each kept as plain text so any platform can use it: the rules in markdown, the values in JSON. Nothing here depends on a framework or a programming language.

## Systems

| Folder | System | For |
|---|---|---|
| [self/](self) | Self | The visual and behavioral identity of hazylua's own tools. Its version is in [self/VERSION](self/VERSION) |

## Layout

- **A design system is one folder, complete in itself:** its specification (`STYLES.md`), its tokens, its changelog and version, its assets and its check. Start at the folder's `README.md`. Nothing in one system's folder depends on another's.
- **The root holds only what every system shares:** this file, and [AGENTS.md](AGENTS.md), the rules for working here and for adopting a system in an app.
- **A release is a git tag named for the folder and the version:** `self/v13.0.0`. Tags that are a version alone, `v1.0.0` to `v12.0.0`, are Self's from before this was a collection, when its files were at the root.
