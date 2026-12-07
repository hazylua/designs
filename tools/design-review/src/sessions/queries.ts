// The screen's server data: query keys, and the action each query or change calls.
import { queryOptions } from "@tanstack/react-query";
import { actions } from "astro:actions";
import type { Side } from "../candidates/ui.ts";

/** The home screen. While any session waits for its rounds, it is read again every two seconds, so an agent's answer
 *  appears on its own. */
export const homeQuery = queryOptions({
  queryKey: ["home"],
  queryFn: () => actions.home.orThrow(),
  refetchInterval: (query) => (query.state.data?.sessions.some((s) => s.state === "generating") ? 2000 : false),
});

/** A session as the screen shows it, read again every two seconds while it waits for its rounds. */
export const sessionQuery = (id: string) =>
  queryOptions({
    queryKey: ["session", id],
    queryFn: () => actions.session.orThrow({ id }),
    refetchInterval: (query) => (query.state.data?.state === "generating" ? 2000 : false),
  });

/** A candidate of the round waiting for a verdict, tried and drawn as the round opens. Edits draw it again through
 *  `draw` and put the new drawing here, so the verdict buttons and the candidate read the same answer. */
export const drawingQuery = (id: string, round: number, side: Side) =>
  queryOptions({ queryKey: ["session", id, "drawing", round, side], queryFn: () => actions.draw.orThrow({ id, round, side }) });

export const { startFromPrompt, startFromPlan, runAgain, draw, decide, finish, drop, reopen } = actions;
