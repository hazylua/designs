# Design review

A local app for "this or that" reviews of a design system. You ask for a session in your own words, such as "softer, calmer controls", and an agent turns it into rounds, each a pair of candidates that pass the system's check. You go through the rounds one by one, the two candidates drawn side by side with a panel of the values each sets, and for each you pick A or B, keep the system as it is, or retry with a reason. A pick is written into the system and committed at once. Finishing the session makes the release, and the rounds you retried go, with your reasons, into a follow-up session with different changes.

Sessions come from an agent through the tool's MCP server, any agent that speaks MCP, or from plan files written by hand. A candidate can be a whole screen: an interface file, drawn from its resolved specification.

It runs only on your machine and is never published: it reads and writes this repository's systems and commits to it. It listens on `127.0.0.1:5311` and refuses a request that names another host or changes something from a page served elsewhere.

```bash
cd tools/design-review
pnpm install
pnpm build && pnpm start          # the screen at http://127.0.0.1:5311/ and MCP at /mcp (PORT=<n> to change)
pnpm dev                          # the same, with reloading, while working on the tool
pnpm check-plan <name>.json       # a plan file's shape, and each candidate against the check
pnpm verify                       # types, lint, bucket boundaries, formatting and unit tests
pnpm test:e2e                     # the screen in a browser, against the production build
```

Node 22.18 or later, pnpm and git. A candidate that changes `palettes.json` also needs the palette generator's dependencies (`pnpm install` in `tools/palette-generator`), because the token files are written again from it. `pnpm test:e2e` uses Playwright's Chromium (`pnpm exec playwright install chromium`), or the one `CHROMIUM_PATH` names. It makes real commits for its picks and takes them back off when it is done, so run it with the system's files committed.

## How it is built

The web stack the repository's other app, the palette generator, uses: Astro with the Node adapter, React for the screen, TanStack Query for its server data, i18next for its text, Zod at every input, Vitest beside the code and Playwright in `e2e/`. The code is in domain folders under `src/`:

- `candidates/`: what a candidate, a pair and a plan are (Zod schemas that follow [plan.schema.json](plan.schema.json)), merging changes, the values a panel shows, and the plan files.
- `sessions/`: rounds, tweaks, verdicts, commit messages, releases and follow-ups (pure rules), the history files, the flows the screen and agents run, and the screen itself as React components with its text in `messages/en.json`.
- `systems/`: the design systems' own tools, run from here: each system's check, resolver, manifest and query module, `tools/preview.mjs` and `tools/adapters/html.mjs`. They stay plain Node modules in the repository and are loaded from their files when the app starts, not bundled into it.
- `gallery/`: every view a system can draw on its own (each component, and each example screen with a resolved file), and the chat's references to them.
- `agents/`: the agents the app can start, as commands from a local config, and their runs.
- `mcp/`: the MCP server.
- `app/`, `pages/`, `actions/`, `middleware.ts`: the wiring, the routes, the screen's actions and the local-only guard.

The screen has no look of its own: its components carry class names and data attributes, and `src/app/self.css` with Self's tokens is the styling adapter. A browser test checks that, without it, the page falls back to the browser's defaults.

## Rules it follows

- **Candidates are data, never code.** A candidate is whole files of the system (`components/<name>.json`, `palettes.json`, or `examples/<name>.interface.json` for a screen) and value changes to tokens. Nothing in a candidate is run.
- **Declared, never improvised.** Each candidate is applied to a scratch copy of the system as it is now, its resolved interfaces, manifest and the values `STYLES.md` states are written again with the system's own tools, and the system's check runs there. A candidate that fails is not drawn and cannot be picked; the screen lists what the check reported.
- **Colors come only from the palette generator.** A candidate changes a color through `palettes.json` (a role's palette and tone, or a palette's source); a token change to a color is refused while the system has a `palettes.json`.
- **Screens are drawn from what they resolve to.** A candidate that gives an interface is drawn by [tools/adapters/html.mjs](../adapters/html.mjs) from the resolved file the scratch copy wrote, at rest, in the interface's own mode and density. Picking one adds it to the system's examples.
- **Drawn by the preview.** Any other candidate's drawing is `tools/preview.mjs`'s own page for the scratch copy, cut down to what the candidate changes: the tokens whose values change, the components it changes or that use a changed token, the components the round names in `show`, and the contrast pairs when a color changed.
- **A pick is a commit.** Picking writes the candidate, with its tweaks, into the system's files and commits them on the current branch, once the check passes there. It refuses while the system has uncommitted changes, so nothing of yours goes into the commit, and puts the files back when the check or git refuses. It never pushes. The message has one form for every pick:

  ```
  Review round 2/5: Chip corners

  Design-review session 2026-12-07-softer-controls, "Softer controls": picked B, by claude-opus-5-5. Rounder.

  Changes `size-radius-ctl` to 6px.
  ```

- **Finishing is the release.** When the session committed picks, finishing writes the release with the system's `tools/release.mjs`: the version you give (the next major by default, since changed values break apps) and the CHANGELOG entry, drafted from the picks for you to edit, and commits it as `Release Self <version>: <title>`, listing each pick's commit. The tag is made once it reaches master.

## Plans

A plan is a session written up front: a title, the theme and its rounds, each a pair of candidates. An agent proposes one with `propose_session`; a person can write one in `plans/` ([plan.schema.json](plan.schema.json)):

```json
{
  "$schema": "../plan.schema.json",
  "system": "self",
  "title": "Control shapes and tones",
  "prompt": "Controls with a different feel.",
  "rounds": [
    {
      "prompt": "Controls with softer or sharper corners",
      "show": ["button"],
      "candidates": {
        "a": { "by": "hand", "note": "Sharper.", "tokens": [{ "file": "tokens.json", "token": "size-radius-ctl", "$value": { "value": 2, "unit": "px" } }] },
        "b": { "by": "hand", "note": "Softer.", "files": { "components/chip.json": { "...": "the whole file" } } }
      }
    }
  ]
}
```

An interface in a plan file can leave out `version`: starting the session writes it against the system's current version, so a release doesn't make the plan stale. The check still holds it to the current system.

`by` says who made the candidate: `hand`, or the model's name. `show` is optional. A token change has the shape the preview saves, `{ file, token, $value }`, and only reaches a token with a value of its own. The two plans here are examples: `controls` has a token change, a component file and a palette change, and `alert-screen` two screens.

## Asking for a session

On the home screen, say in the chat what the session should be about, and pick the system and who answers:

- **A configured agent** (Claude Code by default): the app starts it with instructions to read the system, plan the rounds, propose the session through MCP and stop. It runs on your machine with your own sign-in, so Claude Code counts against your Claude plan like any other Claude Code work. A run that fails says why in the chat, with a button to run it again.
- **Any agent connected over MCP:** an agent you run yourself (in a terminal, an editor, any MCP client) calls `await_request`, which hands it the oldest waiting request, then answers with `propose_session` or `say`. The chat shows which agents connected in the last minute. **Copy MCP settings**, beside Ask, copies the server's entry in the `mcpServers` format to paste into a client.

The session shows up in the chat and under "Sessions to review" once its rounds are ready. A request that no agent can meet can be dropped from the chat.

### Pointing at views

The **Gallery** (`/gallery`) draws every component of the system, with its variants and states, and every example screen, as the system is now. **Add to chat** on a view puts it in the chat's context as a reference; the chat lists the references above Ask, each with a button to take it out, and **Reset references** takes them all out. Asking for a session sends the references of its system with the request: the request the agent reads ends with each view and its file (`systems/<system>/components/<name>.json`, or `examples/<name>.interface.json` for a screen), and the session keeps them, shown under your message in the chat. References stay in the chat after you ask, for the next request, until you reset them. They are kept in `history/chat/references.json`, local like the history.

### Adding an agent

Agents are commands, so the app knows nothing of one agent's API. Copy [agents.example.json](agents.example.json) to `agents.json` (not committed) and add one:

```json
{ "agents": { "my-agent": { "label": "My agent", "command": "my-agent", "args": ["--mcp", "{mcpUrl}", "--prompt", "{instructions}"] } } }
```

In `args`, `{instructions}` is what the agent is asked to do, `{mcpUrl}` the MCP endpoint, `{mcpConfig}` a JSON file naming it as the server `design-review` in the `mcpServers` format many agents read, and `{session}` the session. With `"stdin": true` the instructions go to the program's input instead, which is safer on Windows, where an argument cannot hold line breaks. The command runs from the repository's root and must exit when it is done; a run is stopped after 15 minutes. A name in the file replaces the preset of the same name; `DESIGN_REVIEW_AGENTS` names another file.

## A session

1. Open a session from the list. It opens with a line that sums it up (where it is, its rounds by verdict, its release); **Full view** unfolds every round with what each candidate changes, the verdict, reason, commit and tweaks. The round waiting for a verdict is the first undecided one.
2. Each candidate shows whether it passes the check, its drawing, and its values. **Lock scrolling** (on until you turn it off, and remembered) keeps the two drawings, and the two value lists, scrolled to the same place: every value it sets that differs from the system as it is (a new file shows all of them; descriptions are left out). Edit a value and the candidate is tried and drawn again; the edit is a tweak, and "Put back" undoes it.
3. Give a verdict: **Pick A** or **Pick B** (only a candidate that passes; committed at once), **Keep current** (the system stays as it is), or **Retry** (both are wrong; a reason is required). The next round opens. When a round changes a value an earlier round picked, the screen says so: picking replaces it.
4. When every round is decided, **Finish**: with picks, it makes the release (above); with retried rounds, it asks for a follow-up session, from the same agent, whose request lists each retried round with its reason. "End the session now" finishes before every round is decided. A session that committed nothing can be dropped.
5. An ended session, finished or dropped, is read only: its page sums up what it changed, pick by pick with each commit, and its release. Nothing on the screen or over MCP changes it again. **Start a new session from this one** asks for a new session on the same theme, from the same agent, told what the ended one already committed.

## MCP

The app also serves an MCP server at `http://127.0.0.1:5311/mcp` ([src/mcp/server.ts](src/mcp/server.ts), on the MCP SDK): Streamable HTTP, stateless, one JSON answer per request, for local clients only. In Claude Code: `claude mcp add --transport http design-review http://127.0.0.1:5311/mcp`.

- **The system's questions:** every operation of the system's `tools/query.mjs` (`get_manifest`, `get_component`, `get_pattern`, `find_patterns`, `list_tokens`, `get_rules`, `validate_interface`, `resolve_interface`, `read_file`), each run in a fresh process so it answers from the files as they are. Each takes an optional `system`.
- **`propose_session`:** a title, the theme and the rounds, each a prompt and two candidates in the shape of a plan file, `by` naming the model; `session` is the request's session, or a new session starts without one. Every candidate is tried alone on the system as it is; when any fails the check, nothing is shown and every check comes back, by round. Otherwise the rounds become the session's, and the answer gives the screen's address for it.
- **`get_session`:** a session's chat, rounds, verdicts, reasons and commits, and for a follow-up the session it follows; or every session.
- **`await_request`:** waits up to 50 seconds for a request from the screen in a session any connected agent may answer, and takes it for the agent named in `agent`. A request taken and not answered within 10 minutes is offered again.
- **`say`:** words in a session's chat; with `give_up`, the request goes back with them as the reason.

Verdicts, commits and releases stay on the screen, with the person. The agent does not wait for them.

## History

One file per session in `history/`, named by date and title ([history.schema.json](history.schema.json)): the theme, the title, the system and the version the rounds were proposed for, the chat, the agent, the plan file or the session it follows, the gallery views it was asked about; each round with the candidates as given, the check's result for each as last drawn, the verdict, the reason, the tweaks (`{ candidate, path, from, to }`, with `path` a JSON Pointer into the candidate; one per value, its first `from` and latest `to`), when, and the commit of its pick; then the outcome, finished with its release and follow-up, or dropped. The history is local and not committed (`.gitignore`); the commits name the session by its file. Reasons that keep coming back are candidates for new rules in a system's `rules.json`, written by a person.
