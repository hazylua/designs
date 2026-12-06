// What a person and an agent do with sessions: start one, draw and tweak its candidates, decide rounds, keep or drop
// it, commit what it kept, and propose pairs and wait for verdicts. Each flow reads the history file, decides with
// rules and writes the file back; flows that write wait their turn, so two drawings asked for at once, or an agent's
// pair arriving during one, never write the same file over each other.
import { isEmpty, merge, pairNames, panelValues, readPair, screensOf, SIDES, type Changes, type Pair, type Side } from "../candidates/index.ts";
import { getAt } from "../shared/json.ts";
import { err, ok, type Result } from "../shared/result.ts";
import {
  commitChanges,
  commitStatus,
  comparableFiles,
  differences,
  discard,
  drawFocus,
  drawScreen,
  drawsAnything,
  focusOf,
  resolveSystem,
  systemDir,
  systemNames,
  tryChanges,
  writeChanges,
  type CommitStatus,
  type Resolution,
} from "../systems/index.ts";
import {
  agentSays,
  answerRequest,
  askForPair,
  canAddRound,
  claimRequest,
  decide,
  isClaimable,
  keptState,
  lastRound,
  newHistory,
  newPromptHistory,
  openRound,
  openRoundOf,
  pickedOf,
  releaseRequest,
  requestAfterVerdict,
  sessionId,
  tweaked,
  upsertTweak,
  withCheck,
  withLastRound,
} from "./rules.ts";
import { listSessionIds, listSessions, readHistory, sessionExists, writeHistory } from "./store.ts";
import type {
  Check,
  Drawing,
  History,
  OpenRequest,
  PairListing,
  Proposal,
  Round,
  SessionError,
  SessionSummary,
  SessionView,
  Verdict,
  VerdictState,
} from "./types.ts";

let queue: Promise<unknown> = Promise.resolve();
/** Runs `work` after every write before it. */
function serial<T>(work: () => T | Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

const listPairs = (): PairListing[] =>
  pairNames().map((name) => {
    const pair = readPair(name);
    return pair.ok ? { name, prompt: pair.value.prompt, system: pair.value.system, problems: [] } : { name, prompt: "", system: "", problems: [pair.error] };
  });

const loadPair = (name: string): Result<Pair, SessionError> => {
  const pair = readPair(name);
  if (!pair.ok) return err({ code: "bad-pair", problems: pair.error });
  if (!systemNames().includes(pair.value.system)) return err({ code: "bad-pair", problems: `systems/${pair.value.system} has no tools/check.mjs` });
  return ok(pair.value);
};

export const homeState = (): { pairs: PairListing[]; sessions: SessionSummary[]; systems: string[] } => ({
  pairs: listPairs(),
  sessions: listSessions(),
  systems: systemNames(),
});

export function sessionView(id: string): Result<SessionView, SessionError> {
  const h = readHistory(id);
  if (!h.ok) return h;
  return ok({ history: h.value, hasKept: !isEmpty(keptState(h.value)), pairs: listPairs().filter((p) => !p.problems.length && p.system === h.value.system) });
}

/** Starts a session whose first round shows a pair file. */
export const startSession = (pairName: string): Promise<Result<{ id: string }, SessionError>> =>
  serial(() => {
    const pair = loadPair(pairName);
    if (!pair.ok) return pair;
    const now = new Date();
    const h = newHistory(pair.value, resolveSystem(systemDir(pair.value.system)).version, now);
    h.rounds.push(openRound(pairName, pair.value, now));
    const id = sessionId(pair.value.prompt, now, sessionExists);
    writeHistory(id, h);
    return ok({ id });
  });

/** Starts a session from the person's prompt: no round yet, and a request for a pair that `agent` (a configured
 *  agent's name) answers, or any agent connected over MCP when it is null. */
export const startFromPrompt = (system: string, text: string, agent: string | null): Promise<Result<{ id: string }, SessionError>> =>
  serial(() => {
    if (!systemNames().includes(system)) return err({ code: "not-a-system", system });
    if (!text.trim()) return err({ code: "empty-prompt" });
    const now = new Date();
    const id = sessionId(text, now, sessionExists);
    writeHistory(id, newPromptHistory(system, resolveSystem(systemDir(system)).version, text.trim(), agent, now));
    return ok({ id });
  });

/** The person asks for another pair in a session's conversation. */
export const askInSession = (id: string, text: string): Promise<Result<true, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const asked = askForPair(h.value, text, new Date());
    if (!asked.ok) return asked;
    writeHistory(id, asked.value);
    return ok(true);
  });

/** Adds a round from a pair file to a session whose last round is decided. */
export const addRound = (id: string, pairName: string): Promise<Result<{ round: number }, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const can = canAddRound(h.value);
    if (!can.ok) return can;
    const pair = loadPair(pairName);
    if (!pair.ok) return pair;
    if (pair.value.system !== h.value.system) return err({ code: "other-system", system: h.value.system });
    const next = { ...h.value, rounds: [...h.value.rounds, openRound(pairName, pair.value, new Date())] };
    writeHistory(id, next);
    return ok({ round: next.rounds.length });
  });

/* ---------------------------------------------------------------- drawing a candidate */

/** The system with what a session keeps, resolved, and its files as JSON: what a candidate is compared with. One
 *  session at a time is the usual case, so only the latest is remembered; a stale one is cheap to make again. */
type Base = { data: Resolution; files: Map<string, unknown> };
let base: { key: string; value: Base } | null = null;
function baseOf(h: History): Base {
  const kept = keptState(h);
  const key = JSON.stringify([h.system, h.version, kept]);
  if (base?.key === key) return base.value;
  const trial = tryChanges(h.system, kept);
  try {
    base = { key, value: { data: trial.data, files: comparableFiles(trial) } };
    return base.value;
  } finally {
    discard(trial);
  }
}

/** Tries a candidate on top of what the session keeps and draws it when it passes: a screen by the HTML adapter,
 *  anything else by the preview, cut down to what it changes. */
async function draw(h: History, round: Round, side: Side): Promise<Drawing> {
  const before = baseOf(h);
  const candidate = tweaked(round, side);
  const trial = tryChanges(h.system, merge(keptState(h), candidate));
  try {
    const check = { passed: trial.problems.length === 0, problems: trial.problems, release: trial.release };
    let html: string | null = null;
    if (check.passed) {
      const [screen] = screensOf(candidate);
      if (screen) html = drawScreen(trial.dir, screen);
      else {
        const focus = focusOf(differences(before.data, trial.data), trial.data, round.show);
        if (drawsAnything(focus)) html = await drawFocus(trial.dir, h.system, focus, trial.data);
      }
    }
    const values = panelValues(round.candidates[side], (path) => before.files.get(path)).map((v) => ({
      path: v.path,
      original: v.value,
      value: getAt(candidate, v.path),
    }));
    return { check, html, values };
  } finally {
    discard(trial);
  }
}

/** Draws one candidate of the open round, after applying a tweak to one of its values when one is given. */
export const drawCandidate = (id: string, side: Side, tweak?: { path: string; to: unknown }): Promise<Result<Drawing, SessionError>> =>
  serial(async () => {
    const h = readHistory(id);
    if (!h.ok) return h;
    let round = openRoundOf(h.value);
    if (!round) return err({ code: "no-open-round" });
    if (tweak) {
      const next = upsertTweak(round, side, tweak.path, tweak.to);
      if (!next.ok) return next;
      round = next.value;
    }
    const drawing = await draw(h.value, round, side);
    writeHistory(id, withLastRound(h.value, withCheck(round, side, drawing.check)));
    return ok(drawing);
  });

export const decideRound = (id: string, verdict: string, reason: string | undefined): Promise<Result<{ verdict: Verdict }, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const now = new Date();
    const round = decide(openRoundOf(h.value), verdict, reason, now);
    if (!round.ok) return round;
    writeHistory(id, requestAfterVerdict(withLastRound(h.value, round.value), round.value.verdict as Verdict, round.value.reason, now));
    return ok({ verdict: round.value.verdict as Verdict });
  });

/* ---------------------------------------------------------------- ending a session */

/** Writes what the session keeps into the system's own files. Refuses over uncommitted changes, so nothing is lost,
 *  and once the system has moved to another version. */
export const keepSession = (id: string): Promise<Result<{ problems: string[] }, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const can = canAddRound(h.value);
    if (!can.ok) return can;
    const kept = keptState(h.value);
    if (isEmpty(kept)) return err({ code: "nothing-picked" });
    const now = resolveSystem(systemDir(h.value.system)).version;
    if (now !== h.value.version) return err({ code: "version-moved", from: h.value.version, now });
    const before = commitStatus(h.value.system);
    if (before.files.length) return err({ code: "uncommitted", files: before.files.join(", ") });
    const written = writeChanges(h.value.system, kept);
    writeHistory(id, { ...h.value, outcome: { result: "kept", at: new Date().toISOString(), problems: written.problems, commit: null, branch: null } });
    return ok({ problems: written.problems });
  });

export const dropSession = (id: string): Promise<Result<true, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    if (h.value.outcome) return err({ code: "ended" });
    writeHistory(id, { ...h.value, outcome: { result: "dropped", at: new Date().toISOString() } });
    return ok(true);
  });

/** The system's files that differ from the last commit, and the check on them: what committing a kept session takes. */
export function sessionStatus(id: string): Result<CommitStatus, SessionError> {
  const h = readHistory(id);
  return h.ok ? ok(commitStatus(h.value.system)) : h;
}

/** Commits the files a kept session wrote, with the person's message, once the check passes. Never pushes. */
export const commitSession = (id: string, files: string[], message: string): Promise<Result<{ commit: string; branch: string }, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const outcome = h.value.outcome;
    if (outcome?.result !== "kept" || outcome.commit) return err({ code: "nothing-to-commit" });
    const done = commitChanges(h.value.system, files, message);
    if (!done.ok) return err({ code: "commit-refused", reason: done.error });
    writeHistory(id, { ...h.value, outcome: { ...outcome, commit: done.value.commit, branch: done.value.branch } });
    return ok(done.value);
  });

/* ---------------------------------------------------------------- an agent's side */

/**
 * Shows a pair an agent made as a session's next round, or as the first round of a new session. Each candidate is
 * tried on top of what the session keeps first; when either fails, nothing is shown and the checks say why.
 */
export const proposePair = (pair: Pair, session?: string, by = "an agent"): Promise<Result<Proposal, SessionError>> =>
  serial(() => {
    if (!systemNames().includes(pair.system)) return err({ code: "bad-pair", problems: `systems/${pair.system} has no tools/check.mjs` });
    let h: History | null = null;
    if (session) {
      const read = readHistory(session);
      if (!read.ok) return read;
      const can = canAddRound(read.value);
      if (!can.ok) return can;
      if (read.value.system !== pair.system) return err({ code: "other-system", system: read.value.system });
      h = read.value;
    }
    const kept = h ? keptState(h) : merge();
    const checks = {} as Record<Side, Check>;
    for (const side of SIDES) {
      const trial = tryChanges(pair.system, merge(kept, pair.candidates[side]));
      discard(trial);
      checks[side] = { passed: !trial.problems.length, problems: trial.problems, release: trial.release };
    }
    if (SIDES.some((s) => !checks[s].passed)) return ok({ shown: false, checks });
    const now = new Date();
    const history = h ?? newHistory(pair, resolveSystem(systemDir(pair.system)).version, now);
    const id = session ?? sessionId(pair.prompt, now, sessionExists);
    const round = { ...openRound(null, pair, now), checks };
    const withRound = { ...history, rounds: [...history.rounds, round] };
    const next = history.request ? answerRequest(withRound, by, `Round ${withRound.rounds.length} is ready.`, now) : withRound;
    writeHistory(id, next);
    return ok({ shown: true, session: id, round: next.rounds.length, checks });
  });

function verdictState(h: History): VerdictState | null {
  const r = lastRound(h);
  if (r && r.verdict !== null)
    return { status: "decided", round: h.rounds.length, verdict: r.verdict, reason: r.reason, tweaks: r.tweaks, picked: pickedOf(r), outcome: h.outcome };
  if (h.outcome) return { status: "ended", outcome: h.outcome };
  return null;
}

/** The verdict on a session's last round, waiting up to `seconds` for it. `pending` when there is none yet. */
export async function awaitVerdict(
  id: string,
  seconds: number,
  sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)),
): Promise<Result<VerdictState, SessionError>> {
  const until = Date.now() + seconds * 1000;
  for (;;) {
    const h = readHistory(id);
    if (!h.ok) return h;
    const state = verdictState(h.value);
    if (state) return ok(state);
    if (Date.now() >= until) return ok({ status: "pending", round: h.value.rounds.length });
    await sleep(500);
  }
}

/** A session's whole history and what it keeps so far. */
export function sessionDetails(id: string): Result<{ history: History; kept: Changes }, SessionError> {
  const h = readHistory(id);
  return h.ok ? ok({ history: h.value, kept: keptState(h.value) }) : h;
}

export { listSessions };

/* ---------------------------------------------------------------- requests, for agents */

// A request an agent took and neither answered nor gave back is offered again after this long: the agent stopped.
const STALE_MS = 10 * 60 * 1000;
const seen = new Map<string, number>();

/** The agents that asked for work recently, by name: what the screen shows as connected. */
export const agentsSeen = (withinMs = 60_000, now = Date.now()): string[] => [...seen].filter(([, at]) => now - at < withinMs).map(([by]) => by);

/**
 * The oldest request no agent is working on, among sessions any connected agent may answer, taken for `by`; waits up
 * to `seconds` for one. Null when none came.
 */
export async function awaitRequest(by: string, seconds: number, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<OpenRequest | null> {
  const until = Date.now() + seconds * 1000;
  for (;;) {
    seen.set(by, Date.now());
    const taken = await serial((): OpenRequest | null => {
      const now = new Date();
      const open = listSessionIds()
        .flatMap((id) => {
          const h = readHistory(id);
          return h.ok && h.value.agent == null && isClaimable(h.value, now, STALE_MS) ? [{ id, h: h.value }] : [];
        })
        .toSorted((x, y) => (x.h.request?.at ?? "").localeCompare(y.h.request?.at ?? ""));
      const first = open[0];
      if (!first?.h.request) return null;
      writeHistory(first.id, claimRequest(first.h, by, now));
      return { session: first.id, system: first.h.system, request: first.h.request, messages: first.h.messages ?? [], rounds: first.h.rounds.length };
    });
    if (taken || Date.now() >= until) return taken;
    await sleep(1000);
  }
}

/** A configured agent takes a session's open request before it starts; false when there is none to take. */
export const takeRequest = (id: string, by: string): Promise<boolean> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok || !isClaimable(h.value, new Date(), STALE_MS)) return false;
    writeHistory(id, claimRequest(h.value, by, new Date()));
    return true;
  });

/** Gives a request back when the agent that took it stopped without answering it, saying why. */
export const giveBackRequest = (id: string, by: string, why: string): Promise<void> =>
  serial(() => {
    const h = readHistory(id);
    if (h.ok && h.value.request?.takenBy === by) writeHistory(id, releaseRequest(h.value, by, why, new Date()));
  });

/** An agent's words in a session's conversation; with `giveUp`, it also gives back the request it cannot meet. */
export const agentSay = (id: string, by: string, text: string, giveUp: boolean): Promise<Result<true, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    if (!h.value.messages) return err({ code: "no-conversation" });
    writeHistory(id, giveUp && h.value.request ? releaseRequest(h.value, by, text, new Date()) : agentSays(h.value, by, text, new Date()));
    return ok(true);
  });

/** Each session whose request waits for its configured agent and nobody has taken: what the app starts agents for. */
export function waitingForAgents(): Array<{ session: string; agent: string }> {
  const now = new Date();
  return listSessionIds().flatMap((id) => {
    const h = readHistory(id);
    return h.ok && h.value.agent && isClaimable(h.value, now, STALE_MS) ? [{ session: id, agent: h.value.agent }] : [];
  });
}
