# Design review

A local app for judging design candidates two at a time. You ask for something in your own words, an agent makes two candidates, and the pair is drawn side by side, each with a panel of the values it sets; you pick one, reject both with a reason, scrap the round or ask for another pair. Every round is written to a history file. When a session ends you keep what you picked, which writes it into the system's files for a normal release, or drop it.

Pairs come from an agent through the tool's MCP server, any agent that speaks MCP, or from pair files written by hand. A candidate can be a whole screen: an interface file, drawn from its resolved specification.

It runs only on your machine and is never published: it reads and writes this repository's systems and commits to it. It listens on `127.0.0.1:5311` and refuses a request that names another host or changes something from a page served elsewhere.

```bash
cd tools/design-review
pnpm install
pnpm build && pnpm start          # the screen at http://127.0.0.1:5311/ and MCP at /mcp (PORT=<n> to change)
pnpm dev                          # the same, with reloading, while working on the tool
pnpm check-pair <name>.json       # a pair file's shape, and each candidate against the check
pnpm verify                       # types, lint, bucket boundaries, formatting and unit tests
pnpm test:e2e                     # the screen in a browser, against the production build
```

Node 22.18 or later and pnpm. A candidate that changes `palettes.json` also needs the palette generator's dependencies (`pnpm install` in `tools/palette-generator`), because the token files are written again from it. `pnpm test:e2e` uses Playwright's Chromium (`pnpm exec playwright install chromium`), or the one `CHROMIUM_PATH` names.

## How it is built

The web stack the repository's other app, the palette generator, uses: Astro with the Node adapter, React for the screen, TanStack Query for its server data, i18next for its text, Zod at every input, Vitest beside the code and Playwright in `e2e/`. The code is in domain folders under `src/`:

- `candidates/`: what a candidate and a pair are (Zod schemas that follow [pair.schema.json](pair.schema.json)), merging changes, the values a panel shows, and the pair files.
- `sessions/`: rounds, tweaks, verdicts and what a session keeps (pure rules), the history files, the flows the screen and agents run, and the screen itself as React components with its text in `messages/en.json`.
- `systems/`: the design systems' own tools, run from here: each system's check, resolver, manifest and query module, `tools/preview.mjs` and `tools/adapters/html.mjs`. They stay plain Node modules in the repository and are loaded from their files when the app starts, not bundled into it.
- `agents/`: the agents the app can start, as commands from a local config, and their runs.
- `mcp/`: the MCP server.
- `app/`, `pages/`, `actions/`, `middleware.ts`: the wiring, the routes, the screen's actions and the local-only guard.

The screen has no look of its own: its components carry class names and data attributes, and `src/app/self.css` with Self's tokens is the styling adapter. A browser test checks that, without it, the page falls back to the browser's defaults.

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

## Asking for pairs

On the home screen, say what to make, pick the system and who answers:

- **A configured agent** (Claude Code by default): the app starts it for each request with instructions to read the session, propose a pair through MCP and stop. It runs on your machine with your own sign-in, so Claude Code counts against your Claude plan like any other Claude Code work. A run that fails says why in the conversation, with a button to run it again.
- **Any agent connected over MCP:** an agent you run yourself (in a terminal, an editor, any MCP client) calls `await_request`, which hands it the oldest waiting request, then answers with `propose_pair` or `say`. The conversation shows which agents connected in the last minute.

Each session started this way has a conversation. Write in it after a round to ask for another pair, or for what to change; **Try again** and **Reject both** ask on their own, with the reason. The agent reads the whole conversation and every earlier verdict and reason before it answers.

### Adding an agent

Agents are commands, so the app knows nothing of one agent's API. Copy [agents.example.json](agents.example.json) to `agents.json` (not committed) and add one:

```json
{ "agents": { "my-agent": { "label": "My agent", "command": "my-agent", "args": ["--mcp", "{mcpUrl}", "--prompt", "{instructions}"] } } }
```

In `args`, `{instructions}` is what the agent is asked to do, `{mcpUrl}` the MCP endpoint, `{mcpConfig}` a JSON file naming it as the server `design-review` in the `mcpServers` format many agents read, and `{session}` the session. With `"stdin": true` the instructions go to the program's input instead, which is safer on Windows, where an argument cannot hold line breaks. The command runs from the repository's root and must exit when it is done; a run is stopped after 15 minutes. A name in the file replaces the preset of the same name; `DESIGN_REVIEW_AGENTS` names another file.

## A session

1. Start a session from a prompt (above) or from a pair file. Its first round shows the first pair.
2. Each candidate shows whether it passes the check, its drawing, and its values. **Lock scrolling** (on until you turn it off, and remembered) keeps the two drawings, and the two value lists, scrolled to the same place: every value it sets that differs from what the session keeps so far (a new file shows all of them; descriptions are left out). Edit a value and the candidate is tried and drawn again; the edit is a tweak, and "Put back" undoes it.
3. Give a verdict: **Pick A** or **Pick B** (only a candidate that passes), **Reject both** (a reason is required), **Scrap the round**, or **Try again** (another pair for the same prompt). A reason can go with any verdict.
4. Then ask for the next pair, or load one from a pair file, built on what is kept so far, or end the session: **Keep** or **Drop**.

What a session keeps is every picked candidate with its tweaks, in round order; a later pick of the same file or token replaces an earlier one.

## MCP

The app also serves an MCP server at `http://127.0.0.1:5311/mcp` ([src/mcp/server.ts](src/mcp/server.ts), on the MCP SDK): Streamable HTTP, stateless, one JSON answer per request, for local clients only. In Claude Code: `claude mcp add --transport http design-review http://127.0.0.1:5311/mcp`.

- **The system's questions:** every operation of the system's `tools/query.mjs` (`get_manifest`, `get_component`, `get_pattern`, `find_patterns`, `list_tokens`, `get_rules`, `validate_interface`, `resolve_interface`, `read_file`), each run in a fresh process so it answers from the files as they are. Each takes an optional `system`.
- **`propose_pair`:** a prompt and two candidates in the shape of a pair file, `by` naming the model. Both are tried on top of what the session keeps; when either fails the check, nothing is shown and the problems come back to the agent. Otherwise the pair becomes the session's next round (a new session without `session`), and the answer gives the screen's address for it. The screen shows a waiting session's new round within two seconds.
- **`await_verdict`:** waits up to 50 seconds for the last round's verdict, then answers `pending` (ask again), `decided` (the verdict, the reason, the tweaks, and the picked candidate with them) or `ended`.
- **`get_session`:** a session's conversation, rounds and what it keeps, or every session.
- **`await_request`:** waits up to 50 seconds for a request from the screen in a session any connected agent may answer, and takes it for the agent named in `agent`. A request taken and not answered within 10 minutes is offered again.
- **`say`:** words in a session's conversation; with `give_up`, the request goes back with them as the reason.

Keeping, dropping and committing stay on the screen, with the person. A round an agent proposed has no pair file; its history records `pair` as null.

## History

One file per session in `history/`, named by date and prompt ([history.schema.json](history.schema.json)): the prompt, the system and the version it started from, and each round with its pair, the candidates as given, the check's result for each as last drawn, the verdict, the reason, the tweaks (`{ candidate, path, from, to }`, with `path` a JSON Pointer into the candidate; one per value, its first `from` and latest `to`) and when; then the outcome, kept with its commit or dropped. The history is local and not committed (`.gitignore`). Reasons that keep coming back are candidates for new rules in a system's `rules.json`, written by a person.
