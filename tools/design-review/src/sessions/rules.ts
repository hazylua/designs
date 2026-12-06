import { merge, SIDES, type Candidate, type Changes, type Pair, type Side } from "../candidates/index.ts";
import { getAt, isPrimitive, withValueAt, type Primitive } from "../shared/json.ts";
import { err, ok, type Result } from "../shared/result.ts";
import { VERDICTS, type Check, type History, type Message, type PairRequest, type Round, type SessionError, type Verdict } from "./types.ts";

/** A new session's history, from its first pair. */
export const newHistory = (pair: Pair, version: string, now: Date): History => ({
  $schema: "../history.schema.json",
  prompt: pair.prompt,
  system: pair.system,
  version,
  startedAt: now.toISOString(),
  rounds: [],
  outcome: null,
});

/** A round opened from a pair: its candidates as written, no verdict yet. `pairName` is null for an agent's pair. */
export const openRound = (pairName: string | null, pair: Pair, now: Date): Round => ({
  pair: pairName,
  prompt: pair.prompt,
  show: pair.show ?? [],
  candidates: structuredClone(pair.candidates),
  checks: {},
  verdict: null,
  reason: null,
  tweaks: [],
  openedAt: now.toISOString(),
  at: null,
});

export const lastRound = (h: History): Round | null => h.rounds.at(-1) ?? null;
/** The round waiting for a verdict, if any: always the last. */
export const openRoundOf = (h: History): Round | null => {
  const r = lastRound(h);
  return r && r.verdict === null ? r : null;
};

/** A history with its last round replaced. */
export const withLastRound = (h: History, round: Round): History => ({ ...h, rounds: [...h.rounds.slice(0, -1), round] });

/** Whether a new round can be added: the session is going on and its last round is decided. */
export function canAddRound(h: History): Result<true, SessionError> {
  if (h.outcome) return err({ code: "ended" });
  if (openRoundOf(h)) return err({ code: "undecided-round" });
  return ok(true);
}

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

const isPick = (v: Verdict | null): v is Side => v === "a" || v === "b";

/** What the session keeps so far: every picked candidate, with its tweaks, in the order of its round. */
export const keptState = (h: History): Changes => merge(...h.rounds.flatMap((r) => (isPick(r.verdict) ? [tweaked(r, r.verdict)] : [])));

/** Closes the open round. A rejection needs a reason; a pick needs a candidate that passed the check. */
export function decide(round: Round | null, verdict: string, reason: string | undefined, now: Date): Result<Round, SessionError> {
  if (!round || round.verdict) return err({ code: "no-open-round" });
  if (!(VERDICTS as readonly string[]).includes(verdict)) return err({ code: "unknown-verdict" });
  const v = verdict as Verdict;
  const why = reason?.trim() ?? "";
  if (v === "reject" && !why) return err({ code: "reason-required" });
  if (isPick(v) && !round.checks[v]?.passed) return err({ code: "check-failed", side: v });
  return ok({ ...round, verdict: v, reason: why || null, at: now.toISOString() });
}

/** The candidate a decided round picked, with its tweaks; null when it picked none. */
export const pickedOf = (round: Round): Candidate | null => (isPick(round.verdict) ? tweaked(round, round.verdict) : null);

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

/* ---------------------------------------------------------------- a session's conversation */

/** A new session started from a prompt: no round yet, the prompt as the person's first message and an open request. */
export const newPromptHistory = (system: string, version: string, text: string, agent: string | null, now: Date): History => ({
  $schema: "../history.schema.json",
  prompt: text,
  system,
  version,
  startedAt: now.toISOString(),
  rounds: [],
  outcome: null,
  messages: [{ from: "person", text, at: now.toISOString() }],
  request: { text, at: now.toISOString(), takenBy: null, takenAt: null },
  agent,
});

export const hasConversation = (h: History): boolean => h.messages !== undefined;

/**
 * The person asks for a pair: their words go into the conversation and into the open request, which a pair answers.
 * Words sent while a request is open are added to it. Refused once the session has ended or while a round is open.
 */
export function askForPair(h: History, text: string, now: Date): Result<History, SessionError> {
  const words = text.trim();
  if (!words) return err({ code: "empty-prompt" });
  if (!hasConversation(h)) return err({ code: "no-conversation" });
  const can = canAddRound(h);
  if (!can.ok) return can;
  const at = now.toISOString();
  const request: PairRequest = h.request ? { ...h.request, text: `${h.request.text}\n${words}` } : { text: words, at, takenBy: null, takenAt: null };
  return ok({ ...h, messages: [...(h.messages ?? []), { from: "person", text: words, at }], request });
}

/** What a verdict asks of the agent: Try again and Reject both ask for another pair, with the reason; a pick or a
 *  scrapped round asks for nothing until the person writes. Only a session with a conversation asks. */
export function requestAfterVerdict(h: History, verdict: Verdict, reason: string | null, now: Date): History {
  if (!hasConversation(h) || (verdict !== "retry" && verdict !== "reject")) return h;
  const text = verdict === "retry" ? (reason ? `Try again: ${reason}` : "Try again.") : `Both rejected: ${reason ?? ""}`;
  const asked = askForPair(h, text, now);
  return asked.ok ? asked.value : h;
}

/** Whether an agent can take the open request: nobody has it, or whoever took it has had it longer than `staleMs`. */
export function isClaimable(h: History, now: Date, staleMs: number): boolean {
  const r = h.request;
  if (!r || h.outcome || openRoundOf(h)) return false;
  return r.takenBy === null || r.takenAt === null || now.getTime() - Date.parse(r.takenAt) > staleMs;
}

export const claimRequest = (h: History, by: string, now: Date): History =>
  h.request ? { ...h, request: { ...h.request, takenBy: by, takenAt: now.toISOString() } } : h;

const agentMessage = (by: string, text: string, now: Date): Message => ({ from: "agent", by, text, at: now.toISOString() });

/** A pair answered the open request: it closes, and the conversation says which round answered it. */
export const answerRequest = (h: History, by: string, note: string, now: Date): History =>
  hasConversation(h) ? { ...h, request: null, messages: [...(h.messages ?? []), agentMessage(by, note, now)] } : h;

/** An agent gave up on the open request (it stopped, or cannot meet it): it is free again, with why in the conversation. */
export const releaseRequest = (h: History, by: string, why: string, now: Date): History =>
  h.request ? { ...h, request: { ...h.request, takenBy: null, takenAt: null }, messages: [...(h.messages ?? []), agentMessage(by, why, now)] } : h;

/** An agent's words in the conversation, such as why a request cannot be met with the system. */
export const agentSays = (h: History, by: string, text: string, now: Date): History => ({
  ...h,
  messages: [...(h.messages ?? []), agentMessage(by, text, now)],
});

export { SIDES };
