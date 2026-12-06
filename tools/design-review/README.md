# Design review

A local screen for judging design candidates two at a time. A pair of candidates for one prompt is drawn side by side, each with a panel of the values it sets; you pick one, reject both with a reason, scrap the round or ask for another pair. Every round is written to a history file. When a session ends you keep what you picked, which writes it into the system's files for a normal release, or drop it.

Pairs come from files written by hand, or from an agent through the tool's MCP server. A candidate can be a whole screen: an interface file, drawn from its resolved specification.

```bash
node tools/design-review/review.mjs                      # the screen at http://127.0.0.1:5311/ and MCP at /mcp (--port to change)
node tools/design-review/review.mjs --check <pair.json>  # a pair file's shape, and each candidate against the check
node --test tools/design-review/test/*.test.mjs          # the tests
```

Plain Node 22.18 or later, no dependencies of its own. A candidate that changes `palettes.json` also needs the palette generator's dependencies (`pnpm install` in `tools/palette-generator`), because the token files are written again from it.

## Rules it follows

- **Candidates are data, never code.** A candidate is whole files of the system (`components/<name>.json`, `palettes.json`, or `examples/<name>.interface.json` for a screen) and value changes to tokens. Nothing in a candidate is run.
- **Declared, never improvised.** Each candidate is applied to a scratch copy of the system, on top of what the session keeps so far, its resolved interfaces are written again, and the system's own check runs there. A candidate that fails is not drawn and cannot be picked; the screen lists what the check reported. One section is the exception: a parity failure (STYLES.md still states the old value) is listed as release work, because a candidate cannot change prose and keeping a value is a release anyway. Committing runs the whole check, parity included.
- **Colors come only from the palette generator.** A candidate changes a color through `palettes.json` (a role's palette and tone, or a palette's source); a token change to a color is refused while the system has a `palettes.json`.
- **Screens are drawn from what they resolve to.** A candidate that gives an interface is drawn by [tools/adapters/html.mjs](../adapters/html.mjs) from the resolved file the scratch copy wrote, at rest, in the interface's own mode and density. Keeping one adds it to the system's examples.
- **Drawn by the preview.** Any other candidate's drawing is `tools/preview.mjs`'s own page for the scratch copy, cut down to what the candidate changes: the tokens whose values change, the components it changes or that use a changed token, the components the pair names in `show`, and the contrast pairs when a color changed.
- **Keeping is a release.** Keep writes the picks into the system's files, keeping each file's layout where only values changed. It refuses while the system has uncommitted changes, or once the system's version differs from the one the session started from. Then change `STYLES.md` where it states a value, `VERSION`, the version in `tokens.json` and `CHANGELOG.md`, and commit from the screen: it commits the system's changed files once the check passes, like the preview's Commit, and never pushes or tags.

## Pairs

A pair file in `pairs/` ([pair.schema.json](pair.schema.json)):

```json
{
  "$schema": "../pair.schema.json",
  "prompt": "Controls with softer or sharper corners",
  "system": "self",
  "show": ["button"],
  "candidates": {
    "a": { "by": "hand", "note": "Sharper.", "tokens": [{ "file": "tokens.json", "token": "size-radius-ctl", "$value": { "value": 2, "unit": "px" } }] },
    "b": { "by": "hand", "note": "Softer.", "files": { "components/chip.json": { "...": "the whole file" } } }
  }
}
```

`by` says who made the candidate: `hand`, or later the model's name. `show` is optional. A token change has the shape the preview saves, `{ file, token, $value }`, and only reaches a token with a value of its own. The four pairs here are examples: a token change (`control-corners`), a component file (`chip-shape`), a palette change (`danger-tone`) and two screens (`alert-screen`).

## A session

1. Start a session from a pair. Its first round shows that pair.
2. Each candidate shows whether it passes the check, its drawing, and its values. **Lock scrolling** (on until you turn it off, and remembered) keeps the two drawings, and the two value lists, scrolled to the same place: every value it sets that differs from what the session keeps so far (a new file shows all of them; descriptions are left out). Edit a value and the candidate is tried and drawn again; the edit is a tweak, and "Put back" undoes it.
3. Give a verdict: **Pick A** or **Pick B** (only a candidate that passes), **Reject both** (a reason is required), **Scrap the round**, or **Try again** (another pair for the same prompt). A reason can go with any verdict.
4. Then load the next pair, built on what is kept so far, or end the session: **Keep** or **Drop**.

What a session keeps is every picked candidate with its tweaks, in round order; a later pick of the same file or token replaces an earlier one.

## MCP

`review.mjs` also serves an MCP server at `http://127.0.0.1:5311/mcp` ([mcp.mjs](mcp.mjs)): Streamable HTTP, stateless, one JSON answer per request, for local clients only (a request naming another host or coming from another origin is refused). In Claude Code: `claude mcp add --transport http design-review http://127.0.0.1:5311/mcp`.

- **The system's questions:** every operation of the system's `tools/query.mjs` (`get_manifest`, `get_component`, `get_pattern`, `find_patterns`, `list_tokens`, `get_rules`, `validate_interface`, `resolve_interface`, `read_file`), each run in a fresh process so it answers from the files as they are. Each takes an optional `system`.
- **`propose_pair`:** a prompt and two candidates in the shape of a pair file, `by` naming the model. Both are tried on top of what the session keeps; when either fails the check, nothing is shown and the problems come back to the agent. Otherwise the pair becomes the session's next round (a new session without `session`), and the answer gives the screen's address for it. The screen shows a waiting session's new round within two seconds.
- **`await_verdict`:** waits up to 50 seconds for the last round's verdict, then answers `pending` (ask again), `decided` (the verdict, the reason, the tweaks, and the picked candidate with them) or `ended`.
- **`get_session`:** a session's rounds and what it keeps, or every session.

Keeping, dropping and committing stay on the screen, with the person. A round an agent proposed has no pair file; its history records `pair` as null.

## History

One file per session in `history/`, named by date and prompt ([history.schema.json](history.schema.json)): the prompt, the system and the version it started from, and each round with its pair, the candidates as given, the check's result for each as last drawn, the verdict, the reason, the tweaks (`{ candidate, path, from, to }`, with `path` a JSON Pointer into the candidate; one per value, its first `from` and latest `to`) and when; then the outcome, kept with its commit or dropped. The history is local and not committed (`.gitignore`). Reasons that keep coming back are candidates for new rules in a system's `rules.json`, written by a person.
