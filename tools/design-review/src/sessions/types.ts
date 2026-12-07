// A review session: one theme, its rounds generated up front with a pair each, the verdict on each round, and the
// commits its picks and its release made. Stored as history files; see history.schema.json, which these types follow.
import type { Candidate, Side } from "../candidates/ui.ts";
import type { ViewRef } from "../gallery/ui.ts";
import type { Primitive } from "../shared/json.ts";

/** A round's verdict: pick A or B, keep the system as it is, or retry (both are bad, with a reason). A retried round
 *  carries over, with its reason, into a follow-up session made when the session finishes. */
export const VERDICTS = ["a", "b", "keep", "retry"] as const;
export type Verdict = (typeof VERDICTS)[number];

/** A candidate's check, as last tried: `release` lists what STYLES.md must change to keep it. */
export type Check = { passed: boolean; problems: string[]; release: string[] };

/** A change to one value a candidate holds, by JSON Pointer into the candidate: its first `from`, its latest `to`. */
export type Tweak = { candidate: Side; path: string; from: Primitive; to: Primitive };

export type Round = {
  prompt: string;
  show: string[];
  candidates: Record<Side, Candidate>;
  checks: Partial<Record<Side, Check>>;
  verdict: Verdict | null;
  reason: string | null;
  tweaks: Tweak[];
  at: string | null;
  /** The commit that applied the pick; null for any other verdict. */
  commit: string | null;
};

export type Release = { version: string; commit: string };

export type Outcome = { result: "finished"; at: string; release: Release | null; followUp: string | null } | { result: "dropped"; at: string };

/** A line of the chat about a session: the person asking for it, or an agent answering or saying why it cannot. */
export type Message = { from: "person" | "agent"; text: string; at: string; by?: string };

/** What the person asked for and no agent has answered yet. `takenBy` is the agent working on it, if any. */
export type SessionRequest = { text: string; at: string; takenBy: string | null; takenAt: string | null };

export type History = {
  $schema?: string;
  /** The session's name, as the agent or the plan file gives it; null until its rounds are proposed, except for a
   *  follow-up, named after the session it follows until then. */
  title: string | null;
  /** What the person asked for: the theme. */
  prompt: string;
  system: string;
  /** The system's version when the rounds were proposed (when the session started, before that). */
  version: string;
  startedAt: string;
  rounds: Round[];
  outcome: Outcome | null;
  messages: Message[];
  request: SessionRequest | null;
  /** The configured agent the app starts for this session; null for any agent connected over MCP. */
  agent: string | null;
  /** The plan file the rounds came from; null when an agent proposed them. */
  plan: string | null;
  /** The ended session this one carries on from: it makes that one's retried rounds again, or was reopened from it. */
  follows: string | null;
  /** The gallery's views the person had in the chat's context when asking: what the request is about. */
  references: ViewRef[];
};

/** Where a session is: waiting for its rounds, being reviewed, every round decided, or ended. */
export type SessionState = "generating" | "reviewing" | "decided" | "finished" | "dropped";

export type SessionSummary = {
  id: string;
  title: string | null;
  prompt: string;
  system: string;
  version: string;
  startedAt: string;
  state: SessionState;
  rounds: number;
  decided: number;
  picked: number;
  outcome: Outcome | null;
  follows: string | null;
};

/** A session's lines in the chat on the home screen, with where the session is. */
export type ChatEntry = { session: SessionSummary; messages: Message[]; request: SessionRequest | null; agent: string | null; references: ViewRef[] };

/** A plan file as the home screen lists it: its problems when it cannot be used. */
export type PlanListing = { name: string; title: string; system: string; rounds: number; problems: string[] };

/** Why a session action was refused. Each code has a message, sessions.error.<code>, in the tool's catalog. */
export type SessionError =
  | { code: "not-a-session"; id: string }
  | { code: "ended" }
  | { code: "not-ready" }
  | { code: "has-rounds" }
  | { code: "not-the-round"; round: number }
  | { code: "unknown-verdict" }
  | { code: "reason-required" }
  | { code: "check-failed"; side: Side }
  | { code: "not-a-value"; path: string; side: Side }
  | { code: "wrong-kind"; path: string; kind: string }
  | { code: "uncommitted"; files: string }
  | { code: "bad-plan"; problems: string }
  | { code: "other-system"; system: string }
  | { code: "commit-refused"; reason: string }
  | { code: "release-refused"; reason: string }
  | { code: "release-required" }
  | { code: "bad-version"; version: string; current: string }
  | { code: "has-commits" }
  | { code: "not-ended" }
  | { code: "not-a-system"; system: string }
  | { code: "empty-prompt" };

/** One round's overlap with an earlier picked round: both change `key`, so this round's pick replaces that value. */
export type Overlap = { round: number; key: string };

export type SessionView = {
  history: History;
  state: SessionState;
  /** The index of the round waiting for a verdict, if any: always the first undecided one. */
  current: number | null;
  overlaps: Overlap[];
  /** What finishing takes: the next version and a draft of its CHANGELOG entry, when picks were committed. */
  release: { from: string; version: string; entry: string; canRelease: boolean } | null;
  retried: number;
  /** What the session changed, pick by pick: what an ended session's page sums up. */
  changes: Array<{ round: number; prompt: string; side: Side; commit: string | null; changes: string[] }>;
  /** The sessions that carry on from this one. */
  followedBy: string[];
  /** What each round's candidates change, in words, for the full view. */
  candidateChanges: Array<Record<Side, string[]>>;
};

/** A request waiting for an agent connected over MCP, as await_request gives it. */
export type OpenRequest = { session: string; system: string; request: SessionRequest; follows: string | null };

/** A value in a candidate's panel: as the candidate gives it (`original`) and with the round's tweaks (`value`). */
export type PanelEntry = { path: string; original: unknown; value: unknown };

/** A candidate tried and, when it passes, drawn as a whole HTML page. */
export type Drawing = { check: Check; html: string | null; values: PanelEntry[] };

/** What proposing a session did: shown, or not, with the check of every candidate of every round. */
export type Proposal = { shown: boolean; session: string | null; checks: Array<Record<Side, Check>> };
