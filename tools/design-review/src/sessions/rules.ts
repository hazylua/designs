import { merge, SIDES, type Candidate, type Changes, type Pair, type Side } from "../candidates/index.ts";
import { getAt, isPrimitive, withValueAt, type Primitive } from "../shared/json.ts";
import { err, ok, type Result } from "../shared/result.ts";
import { VERDICTS, type Check, type History, type Round, type SessionError, type Verdict } from "./types.ts";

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

export { SIDES };
