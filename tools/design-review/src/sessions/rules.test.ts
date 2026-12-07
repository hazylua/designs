import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import type { Pair } from "../candidates/index.ts";
import { toolDir } from "../shared/repo.ts";
import type { Result } from "../shared/result.ts";
import {
  claimRequest,
  currentIndex,
  decide,
  followUpRequest,
  isClaimable,
  isNewer,
  newHistory,
  nextMajor,
  overlapsOf,
  pickMessage,
  reopenRequest,
  changesOf,
  releaseEntry,
  releaseMessage,
  releaseRequest,
  roundOf,
  sessionId,
  stateOf,
  tweaked,
  upsertTweak,
  withRound,
  withRounds,
} from "./rules.ts";
import type { History, Round } from "./types.ts";

const now = new Date("2026-12-06T10:00:00Z");
const corners = (a: number, b: number, prompt = "Rounder controls"): Pair => ({
  prompt,
  candidates: {
    a: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: a, unit: "px" } }] },
    b: { by: "hand", note: "Softer.", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: b, unit: "px" } }] },
  },
});
const pair = corners(2, 6);
const PATH = "/tokens/0/$value/value";
const valueOf = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};
const passed = { passed: true, problems: [], release: [] };
const round = (p: Pair = pair): Round => roundOf(p, { a: passed, b: passed });
const start = { system: "self", version: "20.1.0", prompt: "Softer controls", agent: "claude", plan: null, follows: null };
const asked = (): History => newHistory(start, true, now);
const withThree = (): History =>
  valueOf(withRounds(asked(), "Softer controls", [round(), round(corners(3, 5, "Chip corners")), round()], "20.1.0", "agent", now));

describe("a session's life", () => {
  test("asked in words, it opens a request and waits for its rounds", () => {
    const h = asked();
    expect(stateOf(h)).toBe("generating");
    expect(h.messages).toEqual([{ from: "person", text: "Softer controls", at: now.toISOString() }]);
    expect(h.request?.text).toBe("Softer controls");
  });

  test("its rounds answer the request, and come once", () => {
    const h = withThree();
    expect(stateOf(h)).toBe("reviewing");
    expect(h.request).toBeNull();
    expect(h.messages.at(-1)).toMatchObject({ from: "agent", by: "agent", text: "3 rounds are ready." });
    expect(withRounds(h, "Again", [round()], "20.1.0", "agent", now)).toEqual({ ok: false, error: { code: "has-rounds" } });
  });

  test("the round waiting for a verdict is the first undecided one, until every one is decided", () => {
    let h = withThree();
    expect(currentIndex(h)).toBe(0);
    for (const i of [0, 1, 2]) h = withRound(h, i, valueOf(decide(h.rounds[i] as Round, "keep", undefined, now)));
    expect(currentIndex(h)).toBeNull();
    expect(stateOf(h)).toBe("decided");
  });

  test("an agent takes the request, and gives it back when it stops", () => {
    const h = asked();
    expect(isClaimable(h, now, 1000)).toBe(true);
    const taken = claimRequest(h, "Claude Code", now);
    expect(isClaimable(taken, now, 1000)).toBe(false);
    expect(isClaimable(taken, new Date(now.getTime() + 2000), 1000)).toBe(true);
    const back = releaseRequest(taken, "Claude Code", "No model.", now);
    expect(back.request?.takenBy).toBeNull();
    expect(back.messages.at(-1)?.text).toBe("No model.");
  });
});

describe("tweaks", () => {
  test("keep one entry per value, with its first from and latest to", () => {
    let r = round();
    r = valueOf(upsertTweak(r, "a", PATH, 3));
    r = valueOf(upsertTweak(r, "a", PATH, 5));
    expect(r.tweaks).toEqual([{ candidate: "a", path: PATH, from: 2, to: 5 }]);
    expect(tweaked(r, "a").tokens?.[0]?.$value).toEqual({ value: 5, unit: "px" });
    expect(r.candidates.a.tokens?.[0]?.$value).toEqual({ value: 2, unit: "px" });
  });

  test("refuse a value of another kind, and a path that is not a value", () => {
    expect(upsertTweak(round(), "a", PATH, "5")).toEqual({ ok: false, error: { code: "wrong-kind", path: PATH, kind: "number" } });
    expect(upsertTweak(round(), "a", PATH, Number.NaN)).toMatchObject({ ok: false, error: { code: "wrong-kind" } });
    expect(upsertTweak(round(), "a", "/tokens/0/$value", 1)).toMatchObject({ ok: false, error: { code: "not-a-value" } });
  });

  test("a value put back to where it was has no tweak", () => {
    let r = valueOf(upsertTweak(round(), "a", PATH, 3));
    r = valueOf(upsertTweak(r, "a", PATH, 2));
    expect(r.tweaks).toEqual([]);
  });
});

describe("verdicts", () => {
  test("retry needs a reason; keep current needs none", () => {
    expect(decide(round(), "retry", " ", now)).toEqual({ ok: false, error: { code: "reason-required" } });
    expect(valueOf(decide(round(), "retry", "Too round", now))).toMatchObject({ verdict: "retry", reason: "Too round" });
    expect(valueOf(decide(round(), "keep", undefined, now))).toMatchObject({ verdict: "keep", reason: null });
  });

  test("a pick needs a candidate that passed the check", () => {
    expect(decide(roundOf(pair, {}), "a", undefined, now)).toEqual({ ok: false, error: { code: "check-failed", side: "a" } });
  });

  test("the verdicts that went away are refused", () => {
    for (const v of ["reject", "scrap", "maybe"]) expect(decide(round(), v, "why", now)).toEqual({ ok: false, error: { code: "unknown-verdict" } });
  });
});

test("a round that changes a value an earlier pick changed says so", () => {
  let h = withThree();
  h = withRound(h, 0, valueOf(decide(h.rounds[0] as Round, "b", undefined, now)));
  h = withRound(h, 1, valueOf(decide(h.rounds[1] as Round, "keep", undefined, now)));
  expect(overlapsOf(h, 2)).toEqual([{ round: 1, key: "tokens.json#size-radius-ctl" }]);
  expect(overlapsOf(h, 0)).toEqual([]);
});

const decided = (): History => {
  let h = withThree();
  h = withRound(h, 0, { ...valueOf(decide(valueOf(upsertTweak(h.rounds[0] as Round, "b", PATH, 5)), "b", undefined, now)), commit: "abc1234" });
  h = withRound(h, 1, valueOf(decide(h.rounds[1] as Round, "retry", "Both too round", now)));
  return withRound(h, 2, valueOf(decide(h.rounds[2] as Round, "keep", undefined, now)));
};

describe("commits and the release", () => {
  test("a pick's message names the round, the session and what it changes", () => {
    expect(pickMessage(decided(), "2026-12-06-softer", 0)).toBe(
      [
        "Review round 1/3: Rounder controls",
        "",
        'Design-review session 2026-12-06-softer, "Softer controls": picked B, by hand. Softer.',
        "",
        "Changes `size-radius-ctl` to 5px.",
        "",
        "Tweaked before the pick: /tokens/0/$value/value from 6 to 5.",
      ].join("\n"),
    );
  });

  test("the release is a major version, with a breaking item for each pick and its commit in the message", () => {
    expect(nextMajor("20.1.0")).toBe("21.0.0");
    expect(isNewer("21.0.0", "20.1.0")).toBe(true);
    expect(isNewer("20.1.0", "20.1.0")).toBe(false);
    expect(isNewer("21", "20.1.0")).toBe(false);
    const entry = releaseEntry(decided(), "2026-12-06-softer");
    expect(entry).toContain("### Breaking");
    expect(entry).toContain("- **Rounder controls.** `size-radius-ctl` to 5px. Do:");
    expect(entry).not.toContain("Chip corners");
    expect(releaseMessage(decided(), "2026-12-06-softer", "21.0.0")).toBe(
      [
        "Release Self 21.0.0: Softer controls",
        "",
        "From the design-review session 2026-12-06-softer, whose picks are:",
        "",
        "- Round 1, Rounder controls: abc1234",
      ].join("\n"),
    );
  });

  test("retried rounds become the follow-up's request, with their reasons", () => {
    expect(followUpRequest(decided(), "2026-12-06-softer")).toBe(
      [
        'Make these rounds of the session 2026-12-06-softer, "Softer controls", again. Both of their candidates were turned down for the reason given; make a new pair for each, with different changes.',
        "",
        "2. Chip corners: Both too round",
      ].join("\n"),
    );
    expect(followUpRequest(withThree(), "x")).toBeNull();
  });
});

test("a reopened session keeps the theme and is told what the ended one committed", () => {
  const h = decided();
  expect(changesOf(h)).toEqual([{ round: 1, prompt: "Rounder controls", side: "b", commit: "abc1234", changes: ["`size-radius-ctl` to 5px"] }]);
  expect(reopenRequest(h, "2026-12-06-softer")).toBe(
    [
      "Softer controls",
      "",
      'This carries on from the session 2026-12-06-softer, "Softer controls", which committed these picks. Build on them; don\'t propose them again:',
      "",
      "- Rounder controls: `size-radius-ctl` to 5px (abc1234)",
    ].join("\n"),
  );
  expect(reopenRequest(withThree(), "x")).toContain("which committed nothing.");
});

test("a session's file name is its date and prompt, made unique", () => {
  const taken = new Set(["2026-12-06-a-chip-that-reads-less"]);
  expect(sessionId("A chip, that reads less!", now, (id) => taken.has(id))).toBe("2026-12-06-a-chip-that-reads-less-2");
  expect(sessionId("!!!", now, () => false)).toBe("2026-12-06-session");
});

const schema = (name: string) => JSON.parse(readFileSync(join(toolDir, name), "utf8"));

test("a history has every field history.schema.json lists, and a round every field of its round", () => {
  const history = schema("history.schema.json");
  const h = withThree();
  expect(Object.keys(h).toSorted()).toEqual(Object.keys(history.properties).toSorted());
  expect(Object.keys(h.rounds[0] as Round).toSorted()).toEqual([...history.$defs.round.required].toSorted());
  expect([...history.required].toSorted()).toEqual(
    Object.keys(h)
      .filter((k) => k !== "$schema")
      .toSorted(),
  );
});
