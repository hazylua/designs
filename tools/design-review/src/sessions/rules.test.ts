import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import type { Pair } from "../candidates/index.ts";
import { toolDir } from "../shared/repo.ts";
import type { Result } from "../shared/result.ts";
import { decide, keptState, newHistory, openRound, sessionId, tweaked, upsertTweak } from "./rules.ts";
import type { Round, Verdict } from "./types.ts";

const now = new Date("2026-12-06T10:00:00Z");
const pair: Pair = {
  prompt: "Rounder controls",
  system: "self",
  candidates: {
    a: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 2, unit: "px" } }] },
    b: { by: "hand", tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 6, unit: "px" } }] },
  },
};
const PATH = "/tokens/0/$value/value";
const valueOf = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};
const passing = (r: Round): Round => ({ ...r, checks: { a: { passed: true, problems: [], release: [] }, b: { passed: true, problems: [], release: [] } } });

describe("tweaks", () => {
  test("keep one entry per value, with its first from and latest to", () => {
    let round = openRound("x.json", pair, now);
    round = valueOf(upsertTweak(round, "a", PATH, 3));
    round = valueOf(upsertTweak(round, "a", PATH, 5));
    expect(round.tweaks).toEqual([{ candidate: "a", path: PATH, from: 2, to: 5 }]);
    expect(tweaked(round, "a").tokens?.[0]?.$value).toEqual({ value: 5, unit: "px" });
    expect(round.candidates.a.tokens?.[0]?.$value).toEqual({ value: 2, unit: "px" });
  });

  test("refuse a value of another kind, and a path that is not a value", () => {
    const round = openRound("x.json", pair, now);
    expect(upsertTweak(round, "a", PATH, "5")).toEqual({ ok: false, error: { code: "wrong-kind", path: PATH, kind: "number" } });
    expect(upsertTweak(round, "a", PATH, Number.NaN)).toMatchObject({ ok: false, error: { code: "wrong-kind" } });
    expect(upsertTweak(round, "a", "/tokens/0/$value", 1)).toMatchObject({ ok: false, error: { code: "not-a-value" } });
  });

  test("a value put back to where it was has no tweak", () => {
    let round = valueOf(upsertTweak(openRound("x.json", pair, now), "a", PATH, 3));
    round = valueOf(upsertTweak(round, "a", PATH, 2));
    expect(round.tweaks).toEqual([]);
  });
});

describe("verdicts", () => {
  test("rejecting both needs a reason", () => {
    expect(decide(openRound("x.json", pair, now), "reject", " ", now)).toEqual({ ok: false, error: { code: "reason-required" } });
  });

  test("a pick needs a candidate that passed the check", () => {
    expect(decide(openRound("x.json", pair, now), "a", undefined, now)).toEqual({ ok: false, error: { code: "check-failed", side: "a" } });
  });

  test("a verdict closes the round, and a closed round takes no other", () => {
    const decided = valueOf(decide(passing(openRound("x.json", pair, now)), "a", undefined, now));
    expect(decided.verdict).toBe("a");
    expect(decided.at).toBe(now.toISOString());
    expect(decide(decided, "b", undefined, now)).toEqual({ ok: false, error: { code: "no-open-round" } });
    expect(decide(null, "b", undefined, now)).toEqual({ ok: false, error: { code: "no-open-round" } });
  });

  test("an unknown verdict is refused", () => {
    expect(decide(openRound("x.json", pair, now), "maybe", undefined, now)).toEqual({ ok: false, error: { code: "unknown-verdict" } });
  });
});

test("the kept state is every pick with its tweaks, later rounds over earlier ones", () => {
  const h = newHistory(pair, "18.0.0", now);
  const plays: Array<[Verdict, number]> = [
    ["a", 3],
    ["retry", 4],
    ["b", 7],
  ];
  for (const [verdict, value] of plays) {
    const side = verdict === "retry" ? "a" : (verdict as "a" | "b");
    const r = passing(valueOf(upsertTweak(openRound("x.json", pair, now), side, PATH, value)));
    h.rounds.push(valueOf(decide(r, verdict, "because", now)));
  }
  expect(keptState(h)).toEqual({ files: {}, tokens: [{ file: "tokens.json", token: "size-radius-ctl", $value: { value: 7, unit: "px" } }] });
});

test("a session's file name is its date and prompt, made unique", () => {
  const taken = new Set(["2026-12-06-a-chip-that-reads-less"]);
  expect(sessionId("A chip, that reads less!", now, (id) => taken.has(id))).toBe("2026-12-06-a-chip-that-reads-less-2");
  expect(sessionId("!!!", now, () => false)).toBe("2026-12-06-session");
});

const schema = (name: string) => JSON.parse(readFileSync(join(toolDir, name), "utf8"));

test("a history has the fields history.schema.json and pair.schema.json require", () => {
  const history = schema("history.schema.json");
  const h = newHistory(pair, "18.0.0", now);
  const r = openRound("x.json", pair, now);
  expect(
    Object.keys(h)
      .filter((k) => k !== "$schema")
      .toSorted(),
  ).toEqual([...history.required].toSorted());
  expect(Object.keys(r).toSorted()).toEqual([...history.$defs.round.required].toSorted());
  expect(Object.keys(pair).toSorted()).toEqual([...schema("pair.schema.json").required].toSorted());
});
