// The review screen for design candidates: two candidates side by side, drawn from their data by the preview's own
// renderer, each with a panel of the values it sets; the reader picks one, rejects both with a reason, scraps the
// round or asks for another pair. Every round is written to a history file. Keeping writes the picked candidates into
// the system's files and commits them, as tools/preview.mjs --serve does; it never pushes or tags.
// Tooling, not part of any definition: plain Node 22.18 or later, no dependencies.
//
//   node tools/design-review/review.mjs                  serves the screen at http://127.0.0.1:5311/ (--port to change),
//                                                        and the MCP server for agents at http://127.0.0.1:5311/mcp (mcp.mjs)
//   node tools/design-review/review.mjs --check <pair>   checks a pair file in pairs/: its shape, and each candidate
//                                                        against the system's check; exits 1 when one fails
//
// Candidates come from pair files in pairs/, written by hand, or from an agent through the MCP server (see README.md). A candidate is drawn only after it
// passes the system's check, run on a scratch copy of the system with the candidate applied.
import { createServer } from "node:http";
import { basename, join } from "node:path";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { DIRECTION, LOCALE, S, commitChanges, commitStatus, esc, render, repo, resolveSystem, shared } from "../preview.mjs";
import {
  SIDES,
  decide,
  differences,
  discard,
  focusOf,
  getAt,
  historyDir,
  isEmpty,
  keptState,
  merge,
  newHistory,
  openRound,
  pairNames,
  panelValues,
  readHistory,
  readPair,
  screensOf,
  sessionId,
  systemDir,
  tryChanges,
  tweaked,
  upsertTweak,
  writeHistory,
} from "./candidate.mjs";
import { PROTOCOL_VERSIONS, answerMcp } from "./mcp.mjs";
import { resolvedToHtml } from "../adapters/html.mjs";

/* ---------------------------------------------------------------- the screen's own text */
// One catalog, addressed by identifier, with named placeholders and plural categories, as tools/preview.mjs keeps.
const MESSAGES = {
  "page.title": "Design review",
  "home.start": "Start a session",
  "home.startNote": "A session starts from a pair file in tools/design-review/pairs/. Each round shows one pair.",
  "home.pair": "Pair",
  "home.begin": "Start",
  "home.noPairs": "No pair files in tools/design-review/pairs/.",
  "home.badPair": "{pair} cannot be used: {problems}",
  "home.sessions": "Sessions",
  "home.noSessions": "No sessions yet.",
  "home.session": "{prompt}",
  "home.sessionMeta.one": "{system} {version}, {date}, {count} round, {outcome}",
  "home.sessionMeta.other": "{system} {version}, {date}, {count} rounds, {outcome}",
  "outcome.open": "open",
  "outcome.kept": "kept",
  "outcome.dropped": "dropped",
  "session.back": "All sessions",
  "session.meta": "{system} {version}, started {date}",
  "round.heading": "Round {count}: {prompt}",
  "round.pair": "From {pair}",
  "round.proposed": "Proposed by an agent",
  "round.lock": "Lock scrolling",
  "round.lockNote": "Scrolling one candidate's drawing or values scrolls the other's to the same place.",
  "next.waiting": "An agent can propose the next pair; it shows here when it does.",
  "candidate.label": "Candidate {side}",
  "candidate.by": "Made by {by}",
  "candidate.checking": "Checking",
  "candidate.passed": "Passes the check",
  "candidate.failed.one": "Not drawn: the check reports {count} problem",
  "candidate.failed.other": "Not drawn: the check reports {count} problems",
  "candidate.release": "To keep it, STYLES.md must change where it states these values:",
  "candidate.nothing": "Passes the check, and changes nothing that can be drawn.",
  "candidate.frame": "Candidate {side}, drawn",
  "panel.heading": "Values it sets",
  "panel.filter": "Filter values",
  "panel.none": "It sets no value that differs from the kept state.",
  "panel.was": "was {value}",
  "panel.reset": "Put back",
  "panel.resetLabel": "Put back {path}",
  "verdict.heading": "Verdict",
  "verdict.reason": "Reason (required to reject both)",
  "verdict.a": "Pick A",
  "verdict.b": "Pick B",
  "verdict.reject": "Reject both",
  "verdict.scrap": "Scrap the round",
  "verdict.retry": "Try again",
  "verdict.retryNote": "Try again closes this round and asks for a new pair for the same prompt.",
  "summary.heading": "Rounds so far",
  "summary.none": "No round yet.",
  "summary.round": "Round",
  "summary.prompt": "Prompt",
  "summary.verdict": "Verdict",
  "summary.reason": "Reason",
  "summary.tweaks": "Tweaks",
  "summary.tweak": "{candidate} {path}: {from} to {to}",
  "verdict.name.a": "picked A",
  "verdict.name.b": "picked B",
  "verdict.name.reject": "rejected both",
  "verdict.name.scrap": "scrapped",
  "verdict.name.retry": "tried again",
  "next.heading": "Next",
  "next.note": "Go again with another pair, built on what is kept so far, or end the session.",
  "next.round": "Next round",
  "next.keep": "Keep",
  "next.keepNote": "Keep writes every picked candidate, with its tweaks, into the system's files. A kept change is a release: then change STYLES.md where it states a value, VERSION, the version in tokens.json and CHANGELOG.md, and commit them together.",
  "next.drop": "Drop the session",
  "next.nothingKept": "Nothing is picked yet, so there is nothing to keep.",
  "kept.heading": "Kept",
  "kept.written": "Written into the system's files. Now change STYLES.md where it states a value, VERSION, the version in tokens.json and CHANGELOG.md; then commit.",
  "kept.files": "Files that differ from the last commit",
  "kept.release": "VERSION is unchanged. A changed value is a release: change the specification, the version and the changelog, then commit them together.",
  "kept.blocked.one": "The check reports {count} problem. Fix it before committing.",
  "kept.blocked.other": "The check reports {count} problems. Fix them before committing.",
  "kept.refresh": "Check again",
  "kept.message": "Commit message",
  "kept.commit": "Commit",
  "kept.committed": "Committed {commit} to {branch}. Nothing was pushed; tag the release yourself.",
  "kept.defaultMessage": "{prompt}",
  "dropped.heading": "Dropped",
  "dropped.note": "Nothing was written into the system.",
  "error": "Not done: {reason}",
  "busy": "Working",
};

/* ---------------------------------------------------------------- the page's script */
// Written into the page as it is, like tools/preview.mjs's client. It draws every view from the server's JSON.
function client(S, DATA) {
  const { message, number } = S.messenger(DATA.messages, DATA.locale);
  const dates = new Intl.DateTimeFormat(DATA.locale, { dateStyle: "medium", timeStyle: "short" });
  const date = (iso) => (iso ? dates.format(new Date(iso)) : "");
  const app = document.getElementById("app");
  const status = document.getElementById("status");
  const SIDES = ["a", "b"];

  /** An element: el("p", { class: "x" }, "text", child). Attributes starting with "on" are listeners. */
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs ?? {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k in node && k !== "list" && typeof v !== "string") node[k] = v;
      else node.setAttribute(k, v === true ? "" : v);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return node;
  }
  async function api(path, body) {
    const response = await fetch(path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const answer = await response.json();
    if (!response.ok) throw new Error(answer.error || response.statusText);
    return answer;
  }
  /** Runs an action, saying it is busy and what failed. */
  async function act(work) {
    status.textContent = message("busy");
    try {
      await work();
      status.textContent = "";
    } catch (e) {
      status.textContent = message("error", { reason: e.message });
    }
  }
  const shown = (v) => (typeof v === "string" ? v : JSON.stringify(v));
  const outcomeName = (o) => message(o ? `outcome.${o.result}` : "outcome.open");

  /* -------- home: pairs to start from, and every session */
  async function home() {
    const state = await api("api/state");
    const usable = state.pairs.filter((p) => !p.problems.length);
    const select = el("select", { id: "pair" }, usable.map((p) => el("option", { value: p.name }, `${p.name}: ${p.prompt}`)));
    const start = el("section", { class: "card" }, el("h2", {}, message("home.start")), el("p", { class: "muted" }, message("home.startNote")));
    if (usable.length)
      start.append(
        el("div", { class: "row" }, el("label", { for: "pair" }, message("home.pair")), select, el("button", { class: "primary", onclick: () => act(async () => (location.hash = `#s/${(await api("api/sessions", { pair: select.value })).id}`)) }, message("home.begin"))),
      );
    else start.append(el("p", {}, message("home.noPairs")));
    for (const p of state.pairs.filter((p) => p.problems.length)) start.append(el("p", { class: "bad" }, message("home.badPair", { pair: p.name, problems: p.problems.join("; ") })));
    const list = state.sessions.length
      ? el("ul", { class: "sessions" }, state.sessions.map((s) => el("li", {}, el("a", { href: `#s/${s.id}` }, message("home.session", { prompt: s.prompt })), el("span", { class: "muted" }, message("home.sessionMeta", { system: s.system, version: s.version, date: date(s.startedAt), count: s.rounds, outcome: outcomeName(s.outcome) })))))
      : el("p", { class: "muted" }, message("home.noSessions"));
    app.replaceChildren(start, el("section", { class: "card" }, el("h2", {}, message("home.sessions")), list));
  }

  /* -------- a session */
  async function session(id) {
    const view = await api(`api/sessions/${id}`);
    const h = view.history;
    const head = el("header", { class: "session-head" }, el("a", { href: "#" }, message("session.back")), el("h2", {}, h.prompt), el("p", { class: "muted" }, message("session.meta", { system: h.system, version: h.version, date: date(h.startedAt) })));
    const open = h.rounds.at(-1)?.verdict === null ? h.rounds.at(-1) : null;
    app.replaceChildren(head, ...(open ? [round(id, h, open)] : [summary(h), next(id, view)]));
    // An agent adds rounds through the MCP server: while the session waits for a pair, look for one.
    clearTimeout(watching);
    if (!open && !h.outcome) {
      const rounds = h.rounds.length;
      const look = async () => {
        if (location.hash !== `#s/${id}`) return;
        const now = await api(`api/sessions/${id}`).catch(() => null);
        if (now && (now.history.rounds.length !== rounds || now.history.outcome)) return session(id);
        watching = setTimeout(look, 2000);
      };
      watching = setTimeout(look, 2000);
    }
  }
  let watching = null;

  /** A pointer as a reader reads it: the file or the token, then the keys inside, with no escapes. */
  function label(candidate, path) {
    const keys = path.slice(1).split("/").map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"));
    if (keys[0] === "tokens") {
      const t = candidate.tokens[Number(keys[1])];
      return [`${t.file}#${t.token}`, ...keys.slice(3)].join(" › ");
    }
    return keys.slice(1).join(" › ");
  }

  function round(id, h, r) {
    const number_ = h.rounds.length;
    const verdictButtons = {};
    const reason = el("textarea", { id: "reason", rows: 2 });
    const lock = scrollLock();
    const columns = SIDES.map((side) => candidateView(id, r, side, lock, (passed) => {
      verdictButtons[side].disabled = !passed;
    }));
    const decideWith = (verdict) => act(async () => {
      await api(`api/sessions/${id}/verdict`, { verdict, reason: reason.value });
      await session(id);
    });
    for (const v of ["a", "b", "reject", "scrap", "retry"]) verdictButtons[v] = el("button", { class: v === "a" || v === "b" ? "primary" : "", onclick: () => decideWith(v), disabled: v === "a" || v === "b" }, message(`verdict.${v}`));
    const verdict = el(
      "section",
      { class: "card verdict", "aria-labelledby": "verdict-h" },
      el("h3", { id: "verdict-h" }, message("verdict.heading")),
      el("label", { for: "reason" }, message("verdict.reason")),
      reason,
      el("div", { class: "row" }, Object.values(verdictButtons)),
      el("p", { class: "muted" }, message("verdict.retryNote")),
    );
    return el("section", { class: "round" }, el("h3", {}, message("round.heading", { count: number_, prompt: r.prompt })), el("p", { class: "muted mono" }, r.pair ? message("round.pair", { pair: r.pair }) : message("round.proposed")), lock.control, el("div", { class: "pair" }, columns), verdict);
  }
  /** One candidate: its check, its drawing and its values. Every edit asks the server to try it and draw it again. */
  /**
   * Keeps the two candidates' scrolling together while the lock is on: each kind of scroller (the drawing, the
   * values) is registered per side, and scrolling one moves its twin to the same offset. The choice is remembered.
   */
  function scrollLock() {
    const KEY = "design-review.lockScroll";
    const box = el("input", { type: "checkbox", id: "lock-scroll", checked: localStorage.getItem(KEY) !== "off" });
    box.addEventListener("change", () => localStorage.setItem(KEY, box.checked ? "on" : "off"));
    const scrollers = {}; // kind -> side -> a function giving the element (or window) that scrolls
    // A scroller the lock just moved fires its own scroll event; it is not passed back, or a twin that cannot scroll
    // as far (its content is shorter) would pull the one being scrolled back to where it stopped.
    const movedAt = new Map();
    const position = (t) => (t.document ? [t.scrollX, t.scrollY] : [t.scrollLeft, t.scrollTop]);
    function follow(kind, side) {
      if (!box.checked) return;
      const from = scrollers[kind]?.[side]?.();
      const twin = scrollers[kind]?.[side === "a" ? "b" : "a"]?.();
      if (!from || !twin || performance.now() - (movedAt.get(from) ?? -Infinity) < 120) return;
      const [left, top] = position(from);
      const [x, y] = position(twin);
      if (x === left && y === top) return;
      movedAt.set(twin, performance.now());
      twin.scrollTo(left, top);
    }
    /** Registers a scroller; call again when it is replaced, as an iframe's window is on every drawing. */
    function add(kind, side, get) {
      (scrollers[kind] ??= {})[side] = get;
      get()?.addEventListener("scroll", () => follow(kind, side), { passive: true });
    }
    const control = el("div", { class: "row" }, box, el("label", { for: "lock-scroll" }, message("round.lock")), el("span", { class: "muted" }, message("round.lockNote")));
    return { control, add };
  }

  function candidateView(id, r, side, lock, onCheck) {
    const candidate = r.candidates[side];
    const check = el("p", { class: "check" }, message("candidate.checking"));
    const problems = el("ul", { class: "problems" });
    const release = el("div", { class: "warn", hidden: true });
    const frame = el("iframe", { class: "frame", title: message("candidate.frame", { side: side.toUpperCase() }), hidden: true });
    frame.addEventListener("load", () => {
      lock.add("drawing", side, () => frame.contentWindow);
      const doc = frame.contentDocument;
      if (doc) frame.style.blockSize = `${doc.documentElement.scrollHeight}px`;
    });
    const nothing = el("p", { class: "muted", hidden: true }, message("candidate.nothing"));
    const rows = el("tbody");
    const filter = el("input", { type: "search", placeholder: message("panel.filter"), "aria-label": message("panel.filter") });
    const values = el("div", { class: "scroll" }, el("table", {}, rows));
    lock.add("values", side, () => values);
    const panel = el("details", { class: "panel", open: true }, el("summary", {}, message("panel.heading")), filter, values);
    const none = el("p", { class: "muted", hidden: true }, message("panel.none"));
    filter.addEventListener("input", () => {
      const q = filter.value.trim().toLowerCase();
      for (const tr of rows.children) tr.hidden = q !== "" && !tr.dataset.label.toLowerCase().includes(q);
    });
    let seq = 0;
    let built = false;
    const timers = new Map();

    async function draw(tweak) {
      const mine = ++seq;
      const answer = await api(`api/sessions/${id}/draw`, { candidate: side, ...(tweak ?? {}) });
      if (mine !== seq) return; // a later edit's drawing is on its way
      const failed = answer.check.problems.length;
      check.textContent = failed ? message("candidate.failed", { count: failed }) : message("candidate.passed");
      check.className = `check ${failed ? "bad" : "good"}`;
      problems.replaceChildren(...answer.check.problems.map((p) => el("li", {}, p)));
      release.hidden = !answer.check.release.length;
      release.replaceChildren(el("p", {}, message("candidate.release")), el("ul", {}, answer.check.release.map((p) => el("li", {}, p))));
      frame.hidden = failed > 0 || !answer.html;
      nothing.hidden = failed > 0 || Boolean(answer.html);
      if (answer.html) frame.srcdoc = answer.html;
      onCheck(!failed);
      if (!built) build(answer.values);
      else marks(answer.values);
    }
    function build(values) {
      built = true;
      none.hidden = values.length > 0;
      panel.hidden = !values.length;
      rows.replaceChildren(
        ...values.map((v) => {
          const name = label(candidate, v.path);
          const kind = v.original === null ? "string" : typeof v.original;
          const input =
            kind === "boolean"
              ? el("input", { type: "checkbox", checked: v.value, "aria-label": name })
              : el("input", { type: kind === "number" ? "number" : "text", step: kind === "number" ? "any" : undefined, value: String(v.value ?? ""), spellcheck: "false", autocomplete: "off", "aria-label": name });
          const read = () => (kind === "boolean" ? input.checked : kind === "number" ? (input.value.trim() === "" ? NaN : Number(input.value)) : input.value);
          input.addEventListener(kind === "boolean" ? "change" : "input", () => {
            const to = read();
            if (typeof to === "number" && !Number.isFinite(to)) return;
            clearTimeout(timers.get(v.path));
            timers.set(v.path, setTimeout(() => act(() => draw({ path: v.path, to })), 250));
          });
          const was = el("span", { class: "muted was" });
          const reset = el("button", { class: "small", "aria-label": message("panel.resetLabel", { path: name }), onclick: () => {
            if (kind === "boolean") input.checked = v.original;
            else input.value = String(v.original ?? "");
            act(() => draw({ path: v.path, to: v.original }));
          } }, message("panel.reset"));
          return el("tr", { "data-path": v.path, "data-label": name }, el("th", { scope: "row", class: "mono" }, name), el("td", {}, input, " ", was, " ", reset));
        }),
      );
      marks(values);
    }
    /** Says beside each tweaked value what it was. */
    function marks(values) {
      for (const v of values) {
        const tr = rows.querySelector(`tr[data-path="${CSS.escape(v.path)}"]`);
        if (!tr) continue;
        const tweakedNow = JSON.stringify(v.value) !== JSON.stringify(v.original);
        tr.classList.toggle("tweaked", tweakedNow);
        tr.querySelector(".was").textContent = tweakedNow ? message("panel.was", { value: shown(v.original) }) : "";
        tr.querySelector("button").hidden = !tweakedNow;
      }
    }
    act(() => draw());
    return el(
      "article",
      { class: "candidate card" },
      el("h3", {}, message("candidate.label", { side: side.toUpperCase() })),
      el("p", { class: "muted" }, message("candidate.by", { by: candidate.by })),
      candidate.note ? el("p", {}, candidate.note) : null,
      check,
      problems,
      release,
      frame,
      nothing,
      panel,
      none,
    );
  }

  /** Every closed round: verdict, reason, tweaks. */
  function summary(h) {
    const closed = h.rounds.filter((r) => r.verdict);
    if (!closed.length) return el("section", { class: "card" }, el("h3", {}, message("summary.heading")), el("p", { class: "muted" }, message("summary.none")));
    const rows = closed.map((r, i) =>
      el(
        "tr",
        {},
        el("td", {}, number(i + 1)),
        el("td", {}, r.prompt),
        el("td", {}, message(`verdict.name.${r.verdict}`)),
        el("td", {}, r.reason ?? ""),
        el("td", {}, el("ul", { class: "tweaks" }, r.tweaks.map((t) => el("li", { class: "mono" }, message("summary.tweak", { candidate: t.candidate.toUpperCase(), path: label(r.candidates[t.candidate], t.path), from: shown(t.from), to: shown(t.to) }))))),
      ),
    );
    const head = el("tr", {}, ["summary.round", "summary.prompt", "summary.verdict", "summary.reason", "summary.tweaks"].map((k) => el("th", { scope: "col" }, message(k))));
    return el("section", { class: "card" }, el("h3", {}, message("summary.heading")), el("div", { class: "scroll" }, el("table", {}, el("thead", {}, head), el("tbody", {}, rows))));
  }

  /** After a round: another pair, keep, or drop; after the session: what was kept and the commit. */
  function next(id, view) {
    const h = view.history;
    if (h.outcome?.result === "dropped") return el("section", { class: "card" }, el("h3", {}, message("dropped.heading")), el("p", {}, message("dropped.note")));
    if (h.outcome?.result === "kept") return kept(id, view);
    const select = el("select", { id: "next-pair" }, view.pairs.map((p) => el("option", { value: p.name }, `${p.name}: ${p.prompt}`)));
    const reload = () => session(id);
    return el(
      "section",
      { class: "card" },
      el("h3", {}, message("next.heading")),
      el("p", { class: "muted" }, message("next.note")),
      el("p", { class: "muted" }, message("next.waiting")),
      el("div", { class: "row" }, el("label", { for: "next-pair" }, message("home.pair")), select, el("button", { class: "primary", onclick: () => act(async () => (await api(`api/sessions/${id}/rounds`, { pair: select.value }), reload())) }, message("next.round"))),
      el("p", { class: "muted" }, view.kept ? message("next.keepNote") : message("next.nothingKept")),
      el("div", { class: "row" }, el("button", { disabled: !view.kept, onclick: () => act(async () => (await api(`api/sessions/${id}/keep`, {}), reload())) }, message("next.keep")), el("button", { onclick: () => act(async () => (await api(`api/sessions/${id}/drop`, {}), reload())) }, message("next.drop"))),
    );
  }

  function kept(id, view) {
    const h = view.history;
    const box = el("section", { class: "card" }, el("h3", {}, message("kept.heading")));
    if (h.outcome.commit) {
      box.append(el("p", {}, message("kept.committed", { commit: h.outcome.commit, branch: h.outcome.branch ?? "" })));
      return box;
    }
    box.append(el("p", {}, message("kept.written")));
    const body = el("div");
    const text = el("textarea", { id: "commit-message", rows: 3, class: "mono" });
    text.value = message("kept.defaultMessage", { prompt: h.prompt });
    let files = [];
    const commit = el("button", { class: "primary", onclick: () => act(async () => (await api(`api/sessions/${id}/commit`, { files, message: text.value }), session(id))) }, message("kept.commit"));
    const refresh = async () => {
      const s = await api(`api/sessions/${id}/status`);
      files = s.files;
      body.replaceChildren(
        el("h4", {}, message("kept.files")),
        el("ul", { class: "mono" }, s.files.map((f) => el("li", {}, f))),
        s.releaseUnchanged ? el("p", { class: "warn" }, message("kept.release")) : null,
        s.problems.length ? el("p", { class: "bad" }, message("kept.blocked", { count: s.problems.length })) : null,
        el("ul", { class: "problems" }, s.problems.map((p) => el("li", {}, p))),
      );
      commit.disabled = !s.files.length || s.problems.length > 0;
    };
    box.append(body, el("label", { for: "commit-message" }, message("kept.message")), text, el("div", { class: "row" }, el("button", { onclick: () => act(refresh) }, message("kept.refresh")), commit));
    act(refresh);
    return box;
  }

  function show() {
    const m = location.hash.match(/^#s\/([\w-]+)$/);
    act(() => (m ? session(m[1]) : home()));
  }
  window.addEventListener("hashchange", show);
  show();
}

/* ---------------------------------------------------------------- the page */
/** The system's own colors and fonts for the screen: its default combination, and its dark mode where it has one. */
function rootStyle(data) {
  const declare = (tokens) => Object.entries(tokens).map(([n, tk]) => `--${n}:${S.css(tk.type, tk.value)}`).join(";");
  const defaults = Object.fromEntries(Object.entries(data.modifiers).map(([m, v]) => [m, v.default]));
  const find = (combo) => data.combinations.find((c) => Object.entries(combo).every(([k, v]) => c.combo[k] === v));
  const mode = Object.keys(data.modifiers).find((m) => data.modifiers[m].contexts.includes("dark"));
  const light = find(defaults);
  const dark = mode ? find({ ...defaults, [mode]: "dark" }) : null;
  return `:root{${declare(light.tokens)}}${dark ? `@media (prefers-color-scheme:dark){:root{${declare(dark.tokens)}}}` : ""}`;
}

const CSS = `
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;background:var(--color-bg,Canvas);color:var(--color-text,CanvasText);font-family:var(--font-sans,system-ui,sans-serif);font-size:var(--size-type-body,.875rem);line-height:var(--line-height-type-body,1.45)}
h1,h2,h3,h4,p,ul,figure{margin:0}
h1{font-size:var(--size-type-body,.875rem);font-weight:600}
h2{font-size:var(--size-type-title,1.125rem);font-weight:600}
h3{font-size:var(--size-type-prose,1rem);font-weight:600}
h4{font-size:var(--size-type-body,.875rem);font-weight:600}
a{color:var(--color-accent,LinkText)}
:focus-visible{outline:2px solid var(--color-accent,Highlight);outline-offset:2px}
.mono,code{font-family:var(--font-mono,ui-monospace,monospace);font-size:var(--size-type-small,.8125rem);direction:ltr;unicode-bidi:isolate}
.muted{color:var(--color-text-muted,GrayText)}
.bad{color:var(--color-danger,CanvasText);font-weight:600}
.good{color:var(--color-success,CanvasText);font-weight:600}
.warn{border-inline-start:var(--size-rail,3px) solid var(--color-warning,CanvasText);padding-inline-start:8px}
.band{position:sticky;inset-block-start:0;z-index:2;background:var(--color-surface,Canvas);border-block-end:1px solid var(--color-border,GrayText);padding:8px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;min-block-size:45px}
#status{color:var(--color-text-muted,GrayText);font-size:var(--size-type-small,.8125rem)}
main{max-inline-size:1600px;margin-inline:auto;padding:24px 16px 48px;display:grid;gap:16px}
.card{background:var(--color-surface,Canvas);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px);padding:16px;display:grid;gap:12px;align-content:start;min-inline-size:0}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.session-head{display:grid;gap:4px}
.round{display:grid;gap:12px}
.pair{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
@media (min-width:70rem){.pair{grid-template-columns:repeat(2,minmax(0,1fr))}}
.frame{inline-size:100%;block-size:480px;max-block-size:75vh;border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-ctl,4px);background:var(--color-bg,Canvas)}
.problems{font-size:var(--size-type-small,.8125rem)}
.problems:empty{display:none}
.panel{display:grid;gap:8px}
.panel summary{font-weight:600;cursor:pointer}
.panel input[type=search]{inline-size:100%;margin-block:8px}
.scroll{overflow:auto;max-inline-size:100%;max-block-size:420px;border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-ctl,4px)}
table{border-collapse:collapse;inline-size:100%;font-size:var(--size-type-small,.8125rem)}
th,td{padding:4px 8px;text-align:start;vertical-align:middle;border-block-end:1px solid var(--color-border,GrayText)}
thead th{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText);background:var(--color-surface-2,ButtonFace)}
th[scope=row]{font-weight:400;overflow-wrap:anywhere}
tr.tweaked th{font-weight:600}
tr.tweaked input{border-color:var(--color-accent,Highlight)}
.tweaks{padding-inline-start:16px}
button,input,select,textarea{font:inherit;font-size:var(--size-type-small,.8125rem);border:1px solid var(--color-border-strong,GrayText);border-radius:var(--size-radius-ctl,4px);background:var(--color-surface,Field);color:var(--color-text,FieldText);min-inline-size:0}
button,input:not([type=checkbox]),select{block-size:var(--size-control-h,28px);padding-inline:8px}
input[type=number]{inline-size:96px}
textarea{inline-size:100%;padding:8px;resize:vertical}
button{cursor:pointer;font-weight:600}
button.primary{background:var(--color-accent,ButtonText);color:var(--color-accent-contrast,ButtonFace);border-color:transparent}
button.small{block-size:auto;padding:2px 6px;font-weight:400}
button:disabled{opacity:var(--opacity-disabled,.55);cursor:default}
.sessions{display:grid;gap:8px;padding-inline-start:20px}
.sessions li{display:grid;gap:2px}
`;

function page(data) {
  const pageData = { locale: LOCALE, messages: MESSAGES };
  return `<!doctype html>
<html lang="${LOCALE}" dir="${DIRECTION}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(MESSAGES["page.title"])}</title>
<style>${rootStyle(data)}${CSS}</style>
</head>
<body>
<header class="band"><h1>${esc(MESSAGES["page.title"])}</h1><output id="status" aria-live="polite"></output></header>
<main id="app"></main>
<script type="application/json" id="review-data">${JSON.stringify(pageData).replace(/</g, "\\u003c")}</script>
<script>(${client})((${shared})(), JSON.parse(document.getElementById("review-data").textContent));</script>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- sessions */
// One action at a time: two drawings asked for at once would otherwise both write the history file.
let queue = Promise.resolve();
const serial = (work) => {
  const run = queue.then(work, work);
  queue = run.catch(() => {});
  return run;
};

/** The system with what the session keeps, resolved, and its files as JSON: what a candidate is compared with. */
const bases = new Map();
function baseOf(h) {
  const kept = keptState(h);
  const key = JSON.stringify([h.system, h.version, kept]);
  if (!bases.has(key)) {
    const tried = tryChanges(h.system, kept);
    try {
      const files = new Map();
      const read = (path) => files.set(path, JSON.parse(readFileSync(join(tried.dir, path), "utf8")));
      if (existsSync(join(tried.dir, "palettes.json"))) read("palettes.json");
      for (const f of readdirSync(join(tried.dir, "components"))) if (f.endsWith(".json")) read(`components/${f}`);
      bases.clear(); // one session at a time is the usual case; a stale base is cheap to make again
      bases.set(key, { data: tried.data, file: (path) => files.get(path) });
    } finally {
      discard(tried.dir);
    }
  }
  return bases.get(key);
}

const openRoundOf = (h) => (h.rounds.at(-1)?.verdict === null ? h.rounds.at(-1) : null);
const pairList = () =>
  pairNames().map((name) => {
    try {
      const pair = readPair(name);
      return { name, prompt: pair.prompt, system: pair.system, problems: [] };
    } catch (e) {
      return { name, prompt: "", system: "", problems: [e.message] };
    }
  });

function listSessions() {
  if (!existsSync(historyDir)) return [];
  return readdirSync(historyDir)
    .filter((f) => /^[\w-]+\.json$/.test(f))
    .map((f) => {
      const id = f.slice(0, -5);
      try {
        const h = readHistory(id);
        return { id, prompt: h.prompt, system: h.system, version: h.version, startedAt: h.startedAt, rounds: h.rounds.length, outcome: h.outcome };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

function startSession(pairName) {
  const pair = readPair(pairName);
  const version = resolveSystem(systemDir(pair.system)).version;
  const h = newHistory(pair, version);
  h.rounds.push(openRound(pairName, pair));
  mkdirSync(historyDir, { recursive: true });
  const id = sessionId(pair.prompt);
  writeHistory(id, h);
  return { id };
}

function addRound(id, pairName) {
  const h = readHistory(id);
  if (h.outcome) throw new Error("the session has ended");
  if (openRoundOf(h)) throw new Error("decide the open round first");
  const pair = readPair(pairName);
  if (pair.system !== h.system) throw new Error(`${pairName} is for ${pair.system}, the session is for ${h.system}`);
  h.rounds.push(openRound(pairName, pair));
  writeHistory(id, h);
  return { ok: true };
}

/** Tries one candidate of the open round, with its tweaks, on top of what the session keeps, and draws it if it passes. */
async function drawCandidate(id, body) {
  const h = readHistory(id);
  const r = openRoundOf(h);
  if (!r) throw new Error("no open round");
  const side = body?.candidate;
  if (!SIDES.includes(side)) throw new Error("candidate is a or b");
  if (body.path !== undefined) upsertTweak(r, side, body.path, body.to);
  const base = baseOf(h);
  const candidate = tweaked(r, side);
  const tried = tryChanges(h.system, merge(keptState(h), candidate));
  try {
    r.checks[side] = { passed: tried.problems.length === 0, problems: tried.problems, release: tried.release };
    writeHistory(id, h);
    let html = null;
    if (!tried.problems.length) {
      // A screen is drawn as its resolved interface, by the HTML adapter; any other change by the preview's page.
      const screens = screensOf(candidate);
      if (screens.length) html = resolvedToHtml(JSON.parse(readFileSync(join(tried.dir, "examples", `${screens[0]}.resolved.json`), "utf8")), tried.dir).html;
      else {
        const focus = focusOf(differences(base.data, tried.data), tried.data, r.show);
        if (focus.tokens.length || focus.components.length || focus.contrast) html = (await render(tried.dir, { focus, data: tried.data, examplesFrom: systemDir(h.system) })).html;
      }
    }
    const values = panelValues(r.candidates[side], base.file).map((v) => ({ path: v.path, original: v.value, value: getAt(candidate, v.path) }));
    return { check: r.checks[side], html, values };
  } finally {
    discard(tried.dir);
  }
}

function decideRound(id, body) {
  const h = readHistory(id);
  decide(openRoundOf(h), body?.verdict, body?.reason);
  writeHistory(id, h);
  return { ok: true };
}

/** Writes what the session keeps into the system's own files. Refuses over uncommitted changes, so nothing is lost. */
function keep(id) {
  const h = readHistory(id);
  if (h.outcome) throw new Error("the session has ended");
  if (openRoundOf(h)) throw new Error("decide the open round first");
  const kept = keptState(h);
  if (isEmpty(kept)) throw new Error("nothing is picked");
  const dir = systemDir(h.system);
  const now = resolveSystem(dir).version;
  if (now !== h.version) throw new Error(`the session started from ${h.version} and the system is now at ${now}: start a new session`);
  const before = commitStatus(dir);
  if (before.files.length) throw new Error(`the system has uncommitted changes (${before.files.join(", ")}): commit or discard them first`);
  const written = tryChanges(h.system, kept, { into: dir });
  h.outcome = { result: "kept", at: new Date().toISOString(), problems: written.problems, commit: null, branch: null };
  writeHistory(id, h);
  return { ok: true };
}

function drop(id) {
  const h = readHistory(id);
  if (h.outcome) throw new Error("the session has ended");
  h.outcome = { result: "dropped", at: new Date().toISOString() };
  writeHistory(id, h);
  return { ok: true };
}

function commit(id, body) {
  const h = readHistory(id);
  if (h.outcome?.result !== "kept" || h.outcome.commit) throw new Error("nothing kept to commit");
  const done = commitChanges(systemDir(h.system), body);
  Object.assign(h.outcome, { commit: done.commit, branch: done.branch });
  writeHistory(id, h);
  return done;
}

/* ---------------------------------------------------------------- serving */
// Local only, like the preview: it listens on 127.0.0.1 and accepts a change only from its own page.
function serve(port) {
  const send = (res, status, type, body) => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff" });
    res.end(body);
  };
  const json = (res, status, body) => send(res, status, "application/json; charset=utf-8", JSON.stringify(body));
  createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname === "/" && req.method === "GET") {
        // The screen wears the first system's colors; candidates are drawn in their own system's.
        const first = readdirSync(join(repo, "systems")).sort().find((d) => existsSync(join(systemDir(d), "tools", "check.mjs")));
        return send(res, 200, "text/html; charset=utf-8", page(resolveSystem(systemDir(first))));
      }
      if (url.pathname === "/mcp") return mcp(req, res, port, json, send);
      if (url.pathname === "/api/state" && req.method === "GET") return json(res, 200, { pairs: pairList(), sessions: listSessions() });
      const [, id, action] = url.pathname.match(/^\/api\/sessions(?:\/([\w-]+))?(?:\/(rounds|draw|verdict|keep|drop|status|commit))?$/) ?? [];
      if (url.pathname.startsWith("/api/sessions") && req.method === "GET") {
        if (!id) return json(res, 404, { error: "not found" });
        if (action === "status") return json(res, 200, commitStatus(systemDir(readHistory(id).system)));
        if (action) return json(res, 405, { error: "method not allowed" });
        const h = readHistory(id);
        return json(res, 200, { history: h, kept: !isEmpty(keptState(h)), pairs: pairList().filter((p) => !p.problems.length && p.system === h.system) });
      }
      if (url.pathname.startsWith("/api/sessions") && req.method === "POST") {
        if (req.headers.origin !== `http://${req.headers.host}` || !String(req.headers["content-type"]).startsWith("application/json")) return json(res, 403, { error: "only this page can change a session" });
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 1_000_000) return json(res, 413, { error: "too large" });
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return json(res, 400, { error: "not JSON" });
        }
        try {
          const answer = await serial(async () => {
            if (!id && !action) return startSession(body.pair);
            if (action === "rounds") return addRound(id, body.pair);
            if (action === "draw") return drawCandidate(id, body);
            if (action === "verdict") return decideRound(id, body);
            if (action === "keep") return keep(id);
            if (action === "drop") return drop(id);
            if (action === "commit") return commit(id, body);
            throw new Error("not found");
          });
          return json(res, 200, answer);
        } catch (e) {
          return json(res, 400, { error: e.message });
        }
      }
      send(res, 404, "text/plain; charset=utf-8", "Not found");
    } catch (e) {
      send(res, 500, "text/plain; charset=utf-8", e.message);
    }
  }).listen(port, "127.0.0.1", () => console.log(`design review at http://127.0.0.1:${port}/ (Ctrl+C to stop)`));
}

/* ---------------------------------------------------------------- MCP */
// Streamable HTTP without sessions or streams: POST one JSON-RPC message, get one JSON answer. Only local clients: the
// server listens on 127.0.0.1, and a request that names another host or comes from a web page elsewhere is refused,
// so a page in the reader's browser cannot reach it through DNS rebinding.
async function mcp(req, res, port, json, send) {
  const local = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (!local.includes(req.headers.host)) return json(res, 403, { error: "only local clients" });
  if (req.headers.origin && !local.some((h) => req.headers.origin === `http://${h}`)) return json(res, 403, { error: "only local clients" });
  if (req.method !== "POST") {
    res.writeHead(405, { allow: "POST" });
    return res.end();
  }
  const version = req.headers["mcp-protocol-version"];
  if (version && !PROTOCOL_VERSIONS.includes(version)) return json(res, 400, { error: `protocol version ${version} is not supported: ${PROTOCOL_VERSIONS.join(", ")}` });
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4_000_000) return json(res, 413, { error: "too large" });
  }
  let message;
  try {
    message = JSON.parse(raw);
  } catch {
    return json(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "not JSON" } });
  }
  const deps = { screen: (id) => `http://127.0.0.1:${port}/#s/${id}`, listSessions };
  // A proposal writes a session's history, as the screen does, so it waits its turn with the screen's own changes.
  const isProposal = message?.method === "tools/call" && message.params?.name === "propose_pair";
  const answer = isProposal ? await serial(() => answerMcp(message, deps)) : await answerMcp(message, deps);
  if (answer === null) {
    res.writeHead(202);
    return res.end();
  }
  return send(res, 200, "application/json; charset=utf-8", JSON.stringify(answer));
}

/* ---------------------------------------------------------------- checking a pair */
/** Each candidate of a pair file, tried on its own against the system as it is. */
function checkPair(name) {
  const pair = readPair(basename(name));
  let failed = 0;
  for (const side of SIDES) {
    const tried = tryChanges(pair.system, merge(pair.candidates[side]));
    discard(tried.dir);
    console.log(`${side}: ${tried.problems.length ? `${tried.problems.length} problem(s)` : "passes the check"}`);
    for (const p of tried.problems) console.log(`  ${p}`);
    for (const p of tried.release) console.log(`  to keep it, STYLES.md must change: ${p}`);
    failed += tried.problems.length ? 1 : 0;
  }
  return failed;
}

/* ---------------------------------------------------------------- run */
const args = process.argv.slice(2);
const checkAt = args.indexOf("--check");
if (checkAt >= 0) {
  if (!args[checkAt + 1]) throw new Error("--check needs a pair file");
  try {
    process.exit(checkPair(args[checkAt + 1]) ? 1 : 0);
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
} else {
  const portAt = args.indexOf("--port");
  serve(portAt >= 0 ? Number(args[portAt + 1]) : 5311);
}
