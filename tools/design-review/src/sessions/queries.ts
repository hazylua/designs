// The screen's server data: query keys, and the action each query or change calls.
import { queryOptions } from "@tanstack/react-query";
import { actions } from "astro:actions";
import type { Side } from "../candidates/ui.ts";

export const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => actions.home.orThrow() });

/** A session as the screen shows it. While it waits for a pair (no open round, not ended), it is read again every two
 *  seconds, so a round an agent proposes appears on its own. */
export const sessionQuery = (id: string) =>
  queryOptions({
    queryKey: ["session", id],
    queryFn: () => actions.session.orThrow({ id }),
    refetchInterval: (query) => {
      const h = query.state.data?.history;
      const waiting = h && !h.outcome && h.rounds.at(-1)?.verdict !== null; // a round closed, or none yet
      return waiting ? 2000 : false;
    },
  });

/** A candidate of a session's open round, tried and drawn as the round opens. Edits draw it again through `draw` and
 *  put the new drawing here, so the round's verdict buttons and the candidate read the same answer. */
export const drawingQuery = (id: string, side: Side, openedAt: string) =>
  queryOptions({ queryKey: ["session", id, "drawing", openedAt, side], queryFn: () => actions.draw.orThrow({ id, side }) });

export const statusQuery = (id: string) => queryOptions({ queryKey: ["session", id, "status"], queryFn: () => actions.status.orThrow({ id }) });

export const { start, startFromPrompt, ask, runAgain, addRound, draw, decide, keep, drop, commit } = actions;
