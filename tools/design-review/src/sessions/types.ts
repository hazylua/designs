// A review session: the rounds a person judged, one pair each, and what they kept. Stored as history files; see
// history.schema.json, which these types follow.
import type { Candidate, Side } from "../candidates/ui.ts";
import type { Primitive } from "../shared/json.ts";

export const VERDICTS = ["a", "b", "reject", "scrap", "retry"] as const;
export type Verdict = (typeof VERDICTS)[number];

/** A candidate's check, as last tried: `release` lists what STYLES.md must change to keep it. */
export type Check = { passed: boolean; problems: string[]; release: string[] };

/** A change to one value a candidate holds, by JSON Pointer into the candidate: its first `from`, its latest `to`. */
export type Tweak = { candidate: Side; path: string; from: Primitive; to: Primitive };

export type Round = {
  pair: string | null; // the pair file it came from; null when an agent proposed it
  prompt: string;
  show: string[];
  candidates: Record<Side, Candidate>;
  checks: Partial<Record<Side, Check>>;
  verdict: Verdict | null;
  reason: string | null;
  tweaks: Tweak[];
  openedAt: string;
  at: string | null;
};

export type Outcome = { result: "kept"; at: string; problems: string[]; commit: string | null; branch: string | null } | { result: "dropped"; at: string };

/** A line of a session's conversation: the person asking, or an agent answering or saying why it cannot. */
export type Message = { from: "person" | "agent"; text: string; at: string; by?: string };

/** What the person asked for and no pair has answered yet. `takenBy` is the agent working on it, if any. */
export type PairRequest = { text: string; at: string; takenBy: string | null; takenAt: string | null };

export type History = {
  $schema?: string;
  prompt: string;
  system: string;
  version: string;
  startedAt: string;
  rounds: Round[];
  outcome: Outcome | null;
  /** A session started from a prompt has a conversation; one started from a pair file has none. */
  messages?: Message[];
  request?: PairRequest | null;
  /** The configured agent that answers this session's requests; null for any agent connected over MCP. */
  agent?: string | null;
};

export type SessionSummary = { id: string; prompt: string; system: string; version: string; startedAt: string; rounds: number; outcome: Outcome | null };

/** A pair file as the home screen lists it: its problems when it cannot be used. */
export type PairListing = { name: string; prompt: string; system: string; problems: string[] };

/** Why a session action was refused. Each code has a message, sessions.error.<code>, in the tool's catalog. */
export type SessionError =
  | { code: "not-a-session"; id: string }
  | { code: "ended" }
  | { code: "undecided-round" }
  | { code: "no-open-round" }
  | { code: "unknown-verdict" }
  | { code: "reason-required" }
  | { code: "check-failed"; side: Side }
  | { code: "not-a-value"; path: string; side: Side }
  | { code: "wrong-kind"; path: string; kind: string }
  | { code: "nothing-picked" }
  | { code: "version-moved"; from: string; now: string }
  | { code: "uncommitted"; files: string }
  | { code: "bad-pair"; problems: string }
  | { code: "other-system"; system: string }
  | { code: "nothing-to-commit" }
  | { code: "commit-refused"; reason: string }
  | { code: "not-a-system"; system: string }
  | { code: "empty-prompt" }
  | { code: "no-conversation" };

export type SessionView = { history: History; hasKept: boolean; pairs: PairListing[] };

/** A request waiting for an agent connected over MCP, as await_request gives it. */
export type OpenRequest = { session: string; system: string; request: PairRequest; messages: Message[]; rounds: number };

/** A value in a candidate's panel: as the candidate gives it (`original`) and with the round's tweaks (`value`). */
export type PanelEntry = { path: string; original: unknown; value: unknown };

/** A candidate tried and, when it passes, drawn as a whole HTML page. */
export type Drawing = { check: Check; html: string | null; values: PanelEntry[] };

export type Proposal = { shown: false; checks: Record<Side, Check> } | { shown: true; session: string; round: number; checks: Record<Side, Check> };

export type VerdictState =
  | { status: "pending"; round: number }
  | { status: "decided"; round: number; verdict: Verdict; reason: string | null; tweaks: Tweak[]; picked: Candidate | null; outcome: Outcome | null }
  | { status: "ended"; outcome: Outcome };
