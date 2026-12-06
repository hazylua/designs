import { expect, test } from "vitest";
import { answerRequest, askForPair, claimRequest, isClaimable, newPromptHistory, releaseRequest, requestAfterVerdict } from "./rules.ts";

const now = new Date("2026-12-06T20:00:00Z");
const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
const started = () => newPromptHistory("self", "20.1.0", "Softer corners", null, now);

test("a session started from a prompt opens with the prompt as the person's message and an open request", () => {
  const h = started();
  expect(h.rounds).toEqual([]);
  expect(h.messages).toEqual([{ from: "person", text: "Softer corners", at: now.toISOString() }]);
  expect(h.request).toMatchObject({ text: "Softer corners", takenBy: null });
});

test("words sent while a request is open are added to it, and empty words are refused", () => {
  const h = askForPair(started(), "and rounder chips", later(1));
  expect(h.ok && h.value.request?.text).toBe("Softer corners\nand rounder chips");
  expect(askForPair(started(), "  ", later(1))).toEqual({ ok: false, error: { code: "empty-prompt" } });
});

test("a session from a pair file has no conversation to ask in", () => {
  const { messages: _, ...fromPair } = started();
  expect(askForPair(fromPair, "more", now)).toEqual({ ok: false, error: { code: "no-conversation" } });
});

test("Try again and Reject both ask for another pair with the reason; a pick asks for nothing", () => {
  const answered = answerRequest(started(), "test-agent", "Round 1 is ready.", now);
  expect(answered.request).toBeNull();
  expect(requestAfterVerdict(answered, "retry", null, now).request?.text).toBe("Try again.");
  expect(requestAfterVerdict(answered, "reject", "too round", now).request?.text).toBe("Both rejected: too round");
  expect(requestAfterVerdict(answered, "a", null, now).request).toBeNull();
});

test("a taken request is offered again only once whoever took it has gone quiet", () => {
  const taken = claimRequest(started(), "test-agent", now);
  expect(isClaimable(taken, later(5), 10 * 60_000)).toBe(false);
  expect(isClaimable(taken, later(11), 10 * 60_000)).toBe(true);
});

test("a request given back is free again, with the agent's reason in the conversation", () => {
  const back = releaseRequest(claimRequest(started(), "test-agent", now), "test-agent", "No color input.", later(1));
  expect(back.request?.takenBy).toBeNull();
  expect(back.messages?.at(-1)).toMatchObject({ from: "agent", by: "test-agent", text: "No color input." });
});
