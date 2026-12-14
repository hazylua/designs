// What a person and an agent do with sessions: ask for one, propose its rounds, draw and tweak a round's candidates,
// decide each round (a pick is committed right away), and finish the session with its release and the follow-up of
// its retried rounds. Each flow reads the history file, decides with rules and writes the file back; flows that write
// wait their turn, so two drawings asked for at once, or an agent's rounds arriving during one, never write the same
// file over each other.
import { chatReferences, extensionOf, referencesFor, requestWithReferences } from "../gallery/index.ts";
import {
  merge,
  panelValues,
  planNames,
  readPlan,
  screensOf,
  SIDES,
  withSystemVersion,
  type Changes,
  type Pair,
  type Plan,
  type Side,
} from "../candidates/index.ts";
import { getAt } from "../shared/json.ts";
import { err, ok, type Result } from "../shared/result.ts";
import {
  canRelease,
  commitSystem,
  comparableFiles,
  differences,
  discard,
  drawFocus,
  drawScreen,
  drawsAnything,
  focusOf,
  headCommit,
  resolveSystem,
  restoreSystem,
  systemChanges,
  systemDir,
  systemNames,
  systemProblems,
  tryChanges,
  writeChanges,
  writeRelease,
  type Resolution,
} from "../systems/index.ts";
import {
  agentSays,
  changesInWords,
  changesOf,
  claimRequest,
  currentIndex,
  decide,
  followUpRequest,
  hasCommits,
  isClaimable,
  isNewer,
  isPick,
  newHistory,
  nextMajor,
  overlapsOf,
  pickedOf,
  pickMessage,
  releaseEntry,
  releaseMessage,
  releaseRequest,
  reopenedTitle,
  reopenRequest,
  retriedTitle,
  roundOf,
  sessionId,
  stateOf,
  summaryOf,
  tweaked,
  upsertTweak,
  withCheck,
  withRound,
  withRounds,
} from "./rules.ts";
import { listSessionIds, listSessions, readHistory, sessionExists, writeHistory } from "./store.ts";
import type {
  ChatEntry,
  Check,
  Drawing,
  History,
  OpenRequest,
  Outcome,
  PlanListing,
  Proposal,
  Release,
  Round,
  SessionError,
  SessionSummary,
  SessionView,
  Verdict,
} from "./types.ts";

let queue: Promise<unknown> = Promise.resolve();
/** Runs `work` after every write before it. */
function serial<T>(work: () => T | Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

const versionOf = (system: string): string => resolveSystem(systemDir(system)).version;

const listPlans = (): PlanListing[] =>
  planNames().map((name) => {
    const plan = readPlan(name);
    return plan.ok
      ? { name, title: plan.value.title, system: plan.value.system, rounds: plan.value.rounds.length, problems: [] }
      : { name, title: "", system: "", rounds: 0, problems: [plan.error] };
  });

/** The home screen: the chat (each session asked for in words, oldest first), every session, and what starts one. */
export function homeState(): { sessions: SessionSummary[]; chat: ChatEntry[]; plans: PlanListing[]; systems: string[] } {
  const chat = listSessionIds()
    .flatMap((id) => {
      const h = readHistory(id);
      return h.ok && h.value.messages.length
        ? [{ session: summaryOf(id, h.value), messages: h.value.messages, request: h.value.request, agent: h.value.agent, references: h.value.references }]
        : [];
    })
    .toSorted((x, y) => x.session.startedAt.localeCompare(y.session.startedAt));
  return { sessions: listSessions(), chat, plans: listPlans(), systems: systemNames() };
}

export function sessionView(id: string): Result<SessionView, SessionError> {
  const read = readHistory(id);
  if (!read.ok) return read;
  const h = read.value;
  const current = currentIndex(h);
  // Reading the version runs the system's check, so only a session that will release asks for it.
  const from = hasCommits(h) && !h.outcome ? versionOf(h.system) : h.version;
  return ok({
    history: h,
    state: stateOf(h),
    current: h.outcome ? null : current,
    overlaps: current === null ? [] : overlapsOf(h, current),
    release: hasCommits(h) && !h.outcome ? { from, version: nextMajor(from), entry: releaseEntry(h, id), canRelease: canRelease(h.system) } : null,
    retried: h.rounds.filter((r) => r.verdict === "retry").length,
    changes: changesOf(h),
    candidateChanges: h.rounds.map((r) => ({ a: changesInWords(r.candidates.a), b: changesInWords(r.candidates.b) })),
    followedBy: h.outcome ? listSessions().flatMap((s) => (s.follows === id ? [s.id] : [])) : [],
  });
}

/** Asks for a session in words: no rounds yet, and a request that `agent` (a configured agent's name) answers, or
 *  any agent connected over MCP when it is null. */
export const startFromPrompt = (system: string, text: string, agent: string | null): Promise<Result<{ id: string }, SessionError>> =>
  serial(() => {
    if (!systemNames().includes(system)) return err({ code: "not-a-system", system });
    if (!text.trim()) return err({ code: "empty-prompt" });
    const now = new Date();
    const id = sessionId(text, now, sessionExists);
    const references = referencesFor(chatReferences(), system);
    const prompt = text.trim();
    const start = {
      system,
      version: versionOf(system),
      prompt,
      agent,
      plan: null,
      follows: null,
      references,
      request: requestWithReferences(prompt, references, extensionOf),
    };
    writeHistory(id, newHistory(start, true, now));
    return ok({ id });
  });

/** Each candidate of each round tried alone on the system as it is now. */
function checkRounds(system: string, rounds: Pair[]): Array<Record<Side, Check>> {
  return rounds.map((pair) => {
    const checks = {} as Record<Side, Check>;
    for (const side of SIDES) {
      const trial = tryChanges(system, merge(pair.candidates[side]));
      discard(trial);
      checks[side] = { passed: !trial.problems.length, problems: trial.problems, release: trial.release };
    }
    return checks;
  });
}
const allPass = (checks: Array<Record<Side, Check>>): boolean => checks.every((c) => SIDES.every((s) => c[s].passed));

/** Starts a session from a plan file in plans/, once every candidate in it passes the check. */
export const startFromPlan = (name: string): Promise<Result<{ id: string }, SessionError>> =>
  serial(() => {
    const plan = readPlan(name);
    if (!plan.ok) return err({ code: "bad-plan", problems: plan.error });
    const { system, title, prompt } = plan.value;
    if (!systemNames().includes(system)) return err({ code: "not-a-system", system });
    const version = versionOf(system);
    const rounds = withSystemVersion(plan.value.rounds, version);
    const checks = checkRounds(system, rounds);
    if (!allPass(checks)) {
      const failing = checks.flatMap((c, i) => SIDES.flatMap((s) => (c[s].passed ? [] : [`round ${i + 1} ${s.toUpperCase()}: ${c[s].problems.join("; ")}`])));
      return err({ code: "bad-plan", problems: failing.join(" | ") });
    }
    const now = new Date();
    const h = newHistory({ system, version, prompt, agent: null, plan: name, follows: null }, false, now);
    const filled = withRounds(
      h,
      title,
      rounds.map((p, i) => roundOf(p, checks[i] ?? {})),
      version,
      "plan",
      now,
    );
    if (!filled.ok) return filled;
    const id = sessionId(title, now, sessionExists);
    writeHistory(id, filled.value);
    return ok({ id });
  });

/**
 * An agent's plan, shown as the rounds of the session that asked for it, or as a new session when none is named.
 * Every candidate is tried alone on the system first; when any fails, nothing is shown and the checks say why.
 */
export const proposeSession = (plan: Plan, session: string | undefined, by: string): Promise<Result<Proposal, SessionError>> =>
  serial(() => {
    if (!systemNames().includes(plan.system)) return err({ code: "not-a-system", system: plan.system });
    let h: History | null = null;
    if (session) {
      const read = readHistory(session);
      if (!read.ok) return read;
      if (read.value.outcome) return err({ code: "ended" });
      if (read.value.rounds.length) return err({ code: "has-rounds" });
      if (read.value.system !== plan.system) return err({ code: "other-system", system: read.value.system });
      h = read.value;
    }
    const checks = checkRounds(plan.system, plan.rounds);
    if (!allPass(checks)) return ok({ shown: false, session: session ?? null, checks });
    const now = new Date();
    const version = versionOf(plan.system);
    const base = h ?? newHistory({ system: plan.system, version, prompt: plan.prompt, agent: null, plan: null, follows: null }, false, now);
    const filled = withRounds(
      base,
      plan.title,
      plan.rounds.map((p, i) => roundOf(p, checks[i] ?? {})),
      version,
      by,
      now,
    );
    if (!filled.ok) return filled;
    const id = session ?? sessionId(plan.title, now, sessionExists);
    writeHistory(id, filled.value);
    return ok({ shown: true, session: id, checks });
  });

/* ---------------------------------------------------------------- drawing a candidate */

/** The system as it is now, resolved, and its files as JSON: what a candidate is compared with. Picks are committed
 *  as they are made, so the last commit names the state; only the latest is remembered. */
type Base = { data: Resolution; files: Map<string, unknown> };
let base: { key: string; value: Base } | null = null;
function baseOf(system: string): Base {
  const key = JSON.stringify([system, headCommit(), systemChanges(system)]);
  if (base?.key === key) return base.value;
  const trial = tryChanges(system, merge());
  try {
    base = { key, value: { data: trial.data, files: comparableFiles(trial) } };
    return base.value;
  } finally {
    discard(trial);
  }
}

/** Tries a candidate on the system as it is now and draws it when it passes: a screen by the HTML adapter, anything
 *  else by the preview, cut down to what it changes. */
async function draw(h: History, round: Round, side: Side): Promise<Drawing> {
  const before = baseOf(h.system);
  const candidate = tweaked(round, side);
  const trial = tryChanges(h.system, merge(candidate));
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

/** The round waiting for a verdict, when it is round `index`. */
function roundAt(h: History, index: number): Result<Round, SessionError> {
  if (h.outcome) return err({ code: "ended" });
  const current = currentIndex(h);
  if (current === null || current !== index) return err({ code: "not-the-round", round: (current ?? h.rounds.length) + 1 });
  return ok(h.rounds[index] as Round);
}

/** Draws one candidate of the round waiting for a verdict, after applying a tweak to one of its values when one is given. */
export const drawCandidate = (id: string, index: number, side: Side, tweak?: { path: string; to: unknown }): Promise<Result<Drawing, SessionError>> =>
  serial(async () => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const found = roundAt(h.value, index);
    if (!found.ok) return found;
    let round = found.value;
    if (tweak) {
      const next = upsertTweak(round, side, tweak.path, tweak.to);
      if (!next.ok) return next;
      round = next.value;
    }
    const drawing = await draw(h.value, round, side);
    writeHistory(id, withRound(h.value, index, withCheck(round, side, drawing.check)));
    return ok(drawing);
  });

/** Writes a picked candidate into the system and commits it. Refuses over uncommitted changes, so nothing of the
 *  person's is taken into the commit, and puts the files back when the check or git refuses. */
function commitPick(h: History, id: string, index: number): Result<string, SessionError> {
  const round = h.rounds[index] as Round;
  const picked = pickedOf(round);
  if (!picked) return ok("");
  const dirty = systemChanges(h.system);
  if (dirty.length) return err({ code: "uncommitted", files: dirty.join(", ") });
  const written = writeChanges(h.system, merge(picked));
  const problems = [...written.problems, ...systemProblems(h.system)];
  if (problems.length) {
    restoreSystem(h.system);
    return err({ code: "commit-refused", reason: problems.slice(0, 3).join("; ") });
  }
  const done = commitSystem(h.system, pickMessage(h, id, index));
  if (!done.ok) {
    restoreSystem(h.system);
    return err({ code: "commit-refused", reason: done.error });
  }
  return ok(done.value.commit);
}

/** Decides the round waiting for a verdict. A pick is written into the system and committed before it is recorded. */
export const decideRound = (
  id: string,
  index: number,
  verdict: string,
  reason: string | undefined,
): Promise<Result<{ verdict: Verdict; commit: string | null }, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    const found = roundAt(h.value, index);
    if (!found.ok) return found;
    const decided = decide(found.value, verdict, reason, new Date());
    if (!decided.ok) return decided;
    let next = withRound(h.value, index, decided.value);
    let commit: string | null = null;
    if (isPick(decided.value.verdict)) {
      const done = commitPick(next, id, index);
      if (!done.ok) return done;
      commit = done.value;
      next = withRound(next, index, { ...decided.value, commit });
    }
    writeHistory(id, next);
    return ok({ verdict: decided.value.verdict as Verdict, commit });
  });

/* ---------------------------------------------------------------- ending a session */

/** Writes the release with the system's tool and commits it; puts the files back when either refuses. */
function commitRelease(h: History, id: string, version: string, entry: string): Result<Release, SessionError> {
  const current = versionOf(h.system);
  if (!isNewer(version, current)) return err({ code: "bad-version", version, current });
  const dirty = systemChanges(h.system);
  if (dirty.length) return err({ code: "uncommitted", files: dirty.join(", ") });
  const written = writeRelease(h.system, version, entry);
  if (!written.ok) {
    restoreSystem(h.system);
    return err({ code: "release-refused", reason: written.error });
  }
  const done = commitSystem(h.system, releaseMessage(h, id, version));
  if (!done.ok) {
    restoreSystem(h.system);
    return err({ code: "release-refused", reason: done.error });
  }
  return ok({ version, commit: done.value.commit });
}

/**
 * Ends a session that has rounds. When it committed picks, it makes the release (the new version and its CHANGELOG
 * entry) and commits it, which a system without a release tool skips. When it retried rounds, it asks for a follow-up
 * session that makes them again, from their reasons, answered by the same agent. Undecided rounds are left as they are.
 */
export const finishSession = (
  id: string,
  release: { version: string; entry: string } | undefined,
): Promise<Result<{ release: Release | null; followUp: string | null }, SessionError>> =>
  serial(() => {
    const read = readHistory(id);
    if (!read.ok) return read;
    const h = read.value;
    if (h.outcome) return err({ code: "ended" });
    if (!h.rounds.length) return err({ code: "not-ready" });
    let made: Release | null = null;
    if (hasCommits(h) && canRelease(h.system)) {
      if (!release?.entry.trim()) return err({ code: "release-required" });
      const done = commitRelease(h, id, release.version.trim(), release.entry);
      if (!done.ok) return done;
      made = done.value;
    }
    const now = new Date();
    const text = followUpRequest(h, id);
    let followUp: string | null = null;
    if (text) {
      followUp = sessionId(`${h.title ?? h.prompt} again`, now, sessionExists);
      const asked = newHistory({ system: h.system, version: versionOf(h.system), prompt: text, agent: h.agent, plan: null, follows: id }, true, now);
      writeHistory(followUp, { ...asked, title: retriedTitle(h) });
    }
    const outcome: Outcome = { result: "finished", at: now.toISOString(), release: made, followUp };
    writeHistory(id, { ...h, outcome });
    return ok({ release: made, followUp });
  });

/**
 * Starts a new session from an ended one, which stays as it ended: the same theme, asked of the same agent, with
 * what the ended one already committed, so the new rounds build on it rather than repeat it.
 */
export const reopenSession = (id: string): Promise<Result<{ id: string }, SessionError>> =>
  serial(() => {
    const read = readHistory(id);
    if (!read.ok) return read;
    const h = read.value;
    if (!h.outcome) return err({ code: "not-ended" });
    const now = new Date();
    const next = sessionId(`${h.title ?? h.prompt} again`, now, sessionExists);
    const asked = newHistory(
      { system: h.system, version: versionOf(h.system), prompt: reopenRequest(h, id), agent: h.agent, plan: null, follows: id },
      true,
      now,
    );
    writeHistory(next, { ...asked, title: reopenedTitle(h) });
    return ok({ id: next });
  });

/** Drops a session that has committed nothing: its picks, if any, are commits to finish, not to forget. */
export const dropSession = (id: string): Promise<Result<true, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    if (h.value.outcome) return err({ code: "ended" });
    if (hasCommits(h.value)) return err({ code: "has-commits" });
    writeHistory(id, { ...h.value, request: null, outcome: { result: "dropped", at: new Date().toISOString() } });
    return ok(true);
  });

/* ---------------------------------------------------------------- an agent's side */

/** A session's whole history, with the rounds of the session it follows when it makes retried rounds again. */
export function sessionDetails(id: string): Result<{ history: History; follows: History | null; kept: Changes }, SessionError> {
  const h = readHistory(id);
  if (!h.ok) return h;
  const earlier = h.value.follows ? readHistory(h.value.follows) : null;
  const picks = h.value.rounds.flatMap((r) => pickedOf(r) ?? []);
  return ok({ history: h.value, follows: earlier?.ok ? earlier.value : null, kept: merge(...picks) });
}

export { listSessions };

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
          return h.ok && h.value.agent === null && isClaimable(h.value, now, STALE_MS) ? [{ id, h: h.value }] : [];
        })
        .toSorted((x, y) => (x.h.request?.at ?? "").localeCompare(y.h.request?.at ?? ""));
      const first = open[0];
      if (!first?.h.request) return null;
      writeHistory(first.id, claimRequest(first.h, by, now));
      return { session: first.id, system: first.h.system, request: first.h.request, follows: first.h.follows };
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
    if (h.ok && !h.value.outcome && h.value.request?.takenBy === by) writeHistory(id, releaseRequest(h.value, by, why, new Date()));
  });

/** An agent's words in a session's chat; with `giveUp`, it also gives back the request it cannot meet. */
export const agentSay = (id: string, by: string, text: string, giveUp: boolean): Promise<Result<true, SessionError>> =>
  serial(() => {
    const h = readHistory(id);
    if (!h.ok) return h;
    if (h.value.outcome) return err({ code: "ended" });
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
