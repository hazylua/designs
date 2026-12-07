import { changedKeys, SIDES, type Candidate, type Pair, type Side } from "../candidates/index.ts";
import { getAt, isPrimitive, withValueAt, type Primitive } from "../shared/json.ts";
import { err, ok, type Result } from "../shared/result.ts";
import {
  VERDICTS,
  type Check,
  type History,
  type Message,
  type Overlap,
  type Round,
  type SessionError,
  type SessionState,
  type SessionSummary,
  type Verdict,
} from "./types.ts";
import type { ViewRef } from "../gallery/ui.ts";

/** A session's start. `request`, when given, is what agents read in place of the prompt (the prompt with the
 *  references listed, for one). */
type Start = {
  system: string;
  version: string;
  prompt: string;
  agent: string | null;
  plan: string | null;
  follows: string | null;
  references?: ViewRef[];
  request?: string;
};

/** A new session. One asked for in words has the person's words as its first message and a request open for an
 *  agent; one from a plan file gets its rounds right away. */
export const newHistory = (start: Start, asked: boolean, now: Date): History => ({
  $schema: "../history.schema.json",
  title: null,
  prompt: start.prompt,
  system: start.system,
  version: start.version,
  startedAt: now.toISOString(),
  rounds: [],
  outcome: null,
  messages: asked ? [{ from: "person", text: start.prompt, at: now.toISOString() }] : [],
  request: asked ? { text: start.request ?? start.prompt, at: now.toISOString(), takenBy: null, takenAt: null } : null,
  agent: start.agent,
  plan: start.plan,
  follows: start.follows,
  references: start.references ?? [],
});

/** A round from a pair: its candidates as written, no verdict yet, with the checks they passed when proposed. */
export const roundOf = (pair: Pair, checks: Partial<Record<Side, Check>>): Round => ({
  prompt: pair.prompt,
  show: pair.show ?? [],
  candidates: structuredClone(pair.candidates),
  checks,
  verdict: null,
  reason: null,
  tweaks: [],
  at: null,
  commit: null,
});

/** The session with its rounds, which answer its request. Refused once it has rounds or has ended. */
export function withRounds(h: History, title: string, rounds: Round[], version: string, by: string, now: Date): Result<History, SessionError> {
  if (h.outcome) return err({ code: "ended" });
  if (h.rounds.length) return err({ code: "has-rounds" });
  const next: History = { ...h, title, rounds, version };
  return ok(h.request ? answerRequest(next, by, `${rounds.length === 1 ? "1 round is" : `${rounds.length} rounds are`} ready.`, now) : next);
}

/** The index of the round waiting for a verdict: the first undecided one. Null once every round is decided. */
export const currentIndex = (h: History): number | null => {
  const i = h.rounds.findIndex((r) => r.verdict === null);
  return i < 0 ? null : i;
};

export function stateOf(h: History): SessionState {
  if (h.outcome) return h.outcome.result;
  if (!h.rounds.length) return "generating";
  return currentIndex(h) === null ? "decided" : "reviewing";
}

export const isPick = (v: Verdict | null): v is Side => v === "a" || v === "b";
export const hasCommits = (h: History): boolean => h.rounds.some((r) => r.commit !== null);

export function summaryOf(id: string, h: History): SessionSummary {
  return {
    id,
    title: h.title,
    prompt: h.prompt,
    system: h.system,
    version: h.version,
    startedAt: h.startedAt,
    state: stateOf(h),
    rounds: h.rounds.length,
    decided: h.rounds.filter((r) => r.verdict !== null).length,
    picked: h.rounds.filter((r) => isPick(r.verdict)).length,
    outcome: h.outcome,
    follows: h.follows,
  };
}

/** A history with round `i` replaced. */
export const withRound = (h: History, i: number, round: Round): History => ({ ...h, rounds: h.rounds.map((r, j) => (j === i ? round : r)) });

/**
 * The round with a tweak to one value candidate `side` holds, to a value of the same kind. A round keeps one tweak
 * per value: its first `from` and its latest `to`; a value put back to where it was has none.
 */
export function upsertTweak(round: Round, side: Side, path: string, to: unknown): Result<Round, SessionError> {
  const original = getAt(round.candidates[side], path);
  if (original === undefined || !isPrimitive(original)) return err({ code: "not-a-value", path, side });
  const kind = original === null ? "null" : typeof original;
  if (!isPrimitive(to) || (original !== null && typeof to !== kind) || (typeof to === "number" && !Number.isFinite(to)))
    return err({ code: "wrong-kind", path, kind });
  const tweaks = round.tweaks.filter((t) => !(t.candidate === side && t.path === path));
  if (to !== original) tweaks.push({ candidate: side, path, from: original, to: to as Primitive });
  return ok({ ...round, tweaks });
}

/** A candidate with its round's tweaks applied. */
export const tweaked = (round: Round, side: Side): Candidate =>
  round.tweaks.filter((t) => t.candidate === side).reduce((c, t) => withValueAt(c, t.path, t.to), round.candidates[side]);

export const withCheck = (round: Round, side: Side, check: Check): Round => ({ ...round, checks: { ...round.checks, [side]: check } });

/** Closes a round. Retry needs a reason, since the follow-up session makes the round again from it; a pick needs a
 *  candidate that passed the check. */
export function decide(round: Round, verdict: string, reason: string | undefined, now: Date): Result<Round, SessionError> {
  if (!(VERDICTS as readonly string[]).includes(verdict)) return err({ code: "unknown-verdict" });
  const v = verdict as Verdict;
  const why = reason?.trim() ?? "";
  if (v === "retry" && !why) return err({ code: "reason-required" });
  if (isPick(v) && !round.checks[v]?.passed) return err({ code: "check-failed", side: v });
  return ok({ ...round, verdict: v, reason: why || null, at: now.toISOString() });
}

/** The candidate a decided round picked, with its tweaks; null when it picked none. */
export const pickedOf = (round: Round): Candidate | null => (isPick(round.verdict) ? tweaked(round, round.verdict) : null);

/** What round `i` changes that an earlier picked round changed too: picking either of its candidates replaces it. */
export function overlapsOf(h: History, i: number): Overlap[] {
  const round = h.rounds[i];
  if (!round) return [];
  const mine = new Set(SIDES.flatMap((s) => changedKeys(round.candidates[s])));
  return h.rounds.slice(0, i).flatMap((r, j) => {
    const picked = pickedOf(r);
    return picked ? changedKeys(picked).flatMap((key) => (mine.has(key) ? [{ round: j + 1, key }] : [])) : [];
  });
}

/** A file name for a new session: its date and the prompt's first words, unique among those `exists` knows. */
export function sessionId(prompt: string, now: Date, exists: (id: string) => boolean): string {
  const slug =
    prompt
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .split(/[\s_-]+/)
      .slice(0, 6)
      .join("-") || "session";
  const base = `${now.toISOString().slice(0, 10)}-${slug}`;
  let id = base;
  for (let n = 2; exists(id); n++) id = `${base}-${n}`;
  return id;
}

/* ---------------------------------------------------------------- commits and the release */

const nameOf = (system: string): string => system.charAt(0).toUpperCase() + system.slice(1);
const quoted = (h: History): string => (h.title ? `"${h.title}"` : `"${h.prompt.split("\n")[0]}"`);

/** A token value in words: a dimension or duration as its number and unit. */
function valueInWords(v: unknown): string {
  if (isPrimitive(v)) return String(v);
  const o = v as { value?: unknown; unit?: unknown };
  return typeof o.value === "number" && typeof o.unit === "string" ? `${o.value}${o.unit}` : JSON.stringify(v);
}

/** What changed, in words: each token with the value it now has, each whole file by its path. */
export function changesInWords(candidate: Candidate): string[] {
  return [...(candidate.tokens ?? []).map((t) => `\`${t.token}\` to ${valueInWords(t.$value)}`), ...Object.keys(candidate.files ?? {}).map((p) => `\`${p}\``)];
}

/**
 * The commit message of round `i`'s pick, in one format for every pick: the round's prompt in the subject, then the
 * session it came from, the candidate picked and what it changes.
 */
export function pickMessage(h: History, id: string, i: number): string {
  const round = h.rounds[i] as Round;
  const side = round.verdict as Side;
  const candidate = tweaked(round, side);
  const tweaks = round.tweaks.filter((t) => t.candidate === side);
  return [
    `Review round ${i + 1}/${h.rounds.length}: ${round.prompt}`,
    "",
    `Design-review session ${id}, ${quoted(h)}: picked ${side.toUpperCase()}, by ${candidate.by}.${candidate.note ? ` ${candidate.note}` : ""}`,
    "",
    `Changes ${changesInWords(candidate).join(", ")}.`,
    ...(tweaks.length ? ["", `Tweaked before the pick: ${tweaks.map((t) => `${t.path} from ${String(t.from)} to ${String(t.to)}`).join("; ")}.`] : []),
  ].join("\n");
}

/** The next version after `version` for a release of changed values: a major one, as changed values break apps. */
export function nextMajor(version: string): string {
  const major = Number(version.split(".")[0]);
  return Number.isInteger(major) ? `${major + 1}.0.0` : version;
}

export const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
export function isNewer(version: string, than: string): boolean {
  const [x, y] = [version, than].map((v) => (v.match(SEMVER) ?? []).slice(1).map(Number));
  if (x?.length !== 3 || y?.length !== 3) return false;
  for (let k = 0; k < 3; k++) if (x[k] !== y[k]) return (x[k] as number) > (y[k] as number);
  return false;
}

/** A draft of the release's CHANGELOG entry: the theme, then each picked round as a breaking change saying what to do. */
export function releaseEntry(h: History, id: string): string {
  const items = h.rounds.flatMap((r) => {
    const picked = pickedOf(r);
    return picked
      ? [
          `- **${r.prompt.replace(/\.$/, "")}.** ${changesInWords(picked).join(", ")}. Do: nothing where the app takes these values from the tokens; replace any copy of the old ones.`,
        ]
      : [];
  });
  return [`${h.title ?? h.prompt}, picked in the design-review session ${id}.`, "", "### Breaking", "", ...items].join("\n");
}

/** The release commit's message, in the repository's release format, with each pick's commit. */
export function releaseMessage(h: History, id: string, version: string): string {
  const picks = h.rounds.flatMap((r, i) => (r.commit ? [`- Round ${i + 1}, ${r.prompt.replace(/\.$/, "")}: ${r.commit}`] : []));
  return [
    `Release ${nameOf(h.system)} ${version}: ${h.title ?? h.prompt.split("\n")[0]}`,
    "",
    `From the design-review session ${id}, whose picks are:`,
    "",
    ...picks,
  ].join("\n");
}

/** A follow-up's name until its agent gives it one: the name of the session whose rounds it makes again. */
export const retriedTitle = (h: History): string => `${h.title ?? h.prompt.split("\n")[0]}: retried rounds`;

/** The request of the session that makes a finished session's retried rounds again, or null when none was retried. */
export function followUpRequest(h: History, id: string): string | null {
  const retried = h.rounds.flatMap((r, i) => (r.verdict === "retry" ? [`${i + 1}. ${r.prompt.replace(/\.$/, "")}: ${r.reason ?? ""}`] : []));
  if (!retried.length) return null;
  return [
    `Make these rounds of the session ${id}, ${quoted(h)}, again. Both of their candidates were turned down for the reason given; make a new pair for each, with different changes.`,
    "",
    ...retried,
  ].join("\n");
}

/** A reopened session's name until its agent gives it one. */
export const reopenedTitle = (h: History): string => `${h.title ?? h.prompt.split("\n")[0]}, again`;

/** The request of a session started from an ended one: its theme, and what the ended one already committed. */
export function reopenRequest(h: History, id: string): string {
  const picked = h.rounds.flatMap((r) => {
    const c = pickedOf(r);
    return c ? [`- ${r.prompt.replace(/\.$/, "")}: ${changesInWords(c).join(", ")}${r.commit ? ` (${r.commit})` : ""}`] : [];
  });
  return [
    h.prompt,
    "",
    picked.length
      ? `This carries on from the session ${id}, ${quoted(h)}, which committed these picks. Build on them; don't propose them again:`
      : `This carries on from the session ${id}, ${quoted(h)}, which committed nothing.`,
    ...(picked.length ? ["", ...picked] : []),
  ].join("\n");
}

/** What an ended session changed in the system, round by round: each pick with its commit and changes. */
export const changesOf = (h: History): Array<{ round: number; prompt: string; side: Side; commit: string | null; changes: string[] }> =>
  h.rounds.flatMap((r, i) => {
    const c = pickedOf(r);
    return c && isPick(r.verdict) ? [{ round: i + 1, prompt: r.prompt, side: r.verdict, commit: r.commit, changes: changesInWords(c) }] : [];
  });

/* ---------------------------------------------------------------- the request, for agents */

/** Whether an agent can take the open request: nobody has it, or whoever took it has had it longer than `staleMs`. */
export function isClaimable(h: History, now: Date, staleMs: number): boolean {
  const r = h.request;
  if (!r || h.outcome || h.rounds.length) return false;
  return r.takenBy === null || r.takenAt === null || now.getTime() - Date.parse(r.takenAt) > staleMs;
}

export const claimRequest = (h: History, by: string, now: Date): History =>
  h.request ? { ...h, request: { ...h.request, takenBy: by, takenAt: now.toISOString() } } : h;

const agentMessage = (by: string, text: string, now: Date): Message => ({ from: "agent", by, text, at: now.toISOString() });

/** The rounds answered the open request: it closes, and the chat says so. */
export const answerRequest = (h: History, by: string, note: string, now: Date): History => ({
  ...h,
  request: null,
  messages: [...h.messages, agentMessage(by, note, now)],
});

/** An agent gave up on the open request (it stopped, or cannot meet it): it is free again, with why in the chat. */
export const releaseRequest = (h: History, by: string, why: string, now: Date): History =>
  h.request ? { ...h, request: { ...h.request, takenBy: null, takenAt: null }, messages: [...h.messages, agentMessage(by, why, now)] } : h;

/** An agent's words in the chat, such as what it is doing. */
export const agentSays = (h: History, by: string, text: string, now: Date): History => ({ ...h, messages: [...h.messages, agentMessage(by, text, now)] });

export { SIDES };
